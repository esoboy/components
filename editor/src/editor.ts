import 'virtual:editor-alpine-bridge'
import { Editor } from '@tiptap/core'
import { NodeSelection } from '@tiptap/pm/state'
import {
    createSerializer,
    isMarkdownLoaded,
    loadMarkdownModule,
    resolveContentFormat,
    setEditorContent,
    type InputFormat,
    type OutputFormat,
} from './content'
import { buildExtensions } from './extensions'
import { clearFormatting } from './formatting'
import {
    createTranslator,
    ensureLocale,
    isLocaleLoaded,
    registerLocale,
    resolveEditorLocale,
    type LocaleMessages,
    type TranslateFn,
} from './i18n'
import {
    insertMediaNodes,
    requestMedia,
    type EditorMediaHost,
    type MediaRequestOptions,
} from './media'
import { handleMediaPaste } from './paste'
import { isSafeLinkURL, mediaBatchKind, normalizeFileRecords, type MediaKind } from './schema'
import { MEDIA_ICONS } from './ui/dialogs'
import { EditorUIShell } from './ui/shell'
import './style.css'

export class EsoboyEditorElement extends HTMLElement implements EditorMediaHost {
    static formAssociated = true
    static registerLocale(locale: string, messages: LocaleMessages): void {
        registerLocale(locale, messages)
    }
    static observedAttributes = [
        'value',
        'initial-value',
        'input-type',
        'output-type',
        'toolbar-preset',
        'toolbar-collapsed',
        'upload-pasted',
        'upload-remote-images',
        'readonly',
        'disabled',
        'required',
        'lang',
        'placeholder',
        'max-height',
        'min-height',
        'maxlength',
        'aria-label',
        'aria-labelledby',
        'aria-describedby',
        'aria-invalid',
        'aria-required',
        'aria-errormessage',
    ]

    readonly internals: ElementInternals
    editor: Editor | null = null
    getMessage: TranslateFn = createTranslator('')
    mediaSession = new AbortController()
    pendingRequests = new Map<
        string,
        {
            resolve: (results: unknown) => void
            reject: (error?: unknown) => void
            cancel: () => void
        }
    >()

    private shell: EditorUIShell | null = null
    private serializeFn: (type: OutputFormat) => string = () => ''
    private _value: string | undefined = undefined
    private _sourceType: InputFormat | null = null
    private preservedSourceType: InputFormat | null = null
    private initialSource = ''
    private initialOutput: string | undefined = undefined
    private dirty = false
    private formDisabled = false
    private pendingUploadCount = 0
    private rafId = 0
    private mountToken = 0
    private resolvedLocale = ''
    private docLangObserver: MutationObserver | null = null
    private onFocusOutBound: (event: FocusEvent) => void
    private onHostClickBound: (event: MouseEvent) => void

    constructor() {
        super()
        this.internals = this.attachInternals()
        this.onFocusOutBound = (event: FocusEvent) => {
            if (event.relatedTarget instanceof Node && this.contains(event.relatedTarget)) return
            if (this.dirty) this.emit('change', this.value)
            this.dirty = false
            this.dispatchEvent(new Event('blur'))
        }
        this.onHostClickBound = (event: MouseEvent) => {
            if (event.target === this) {
                this.focus()
            }
        }
    }

    connectedCallback(): void {
        if (this.editor) return

        const attrInputType = this.getInputType()
        const attrOutputType = this.getOutputType()

        // Support property assignment before custom element upgrade.
        if (Object.prototype.hasOwnProperty.call(this, 'value')) {
            const preUpgrade = (this as unknown as { value: unknown }).value
            delete (this as unknown as { value?: unknown }).value
            if (typeof preUpgrade === 'string') this._value = preUpgrade
        }

        this.initialSource =
            this.getAttribute('value') ?? this.getAttribute('initial-value') ?? this._value ?? ''
        this._value ??= this.initialSource
        const sourceType = this.preservedSourceType ?? attrInputType
        this._sourceType = sourceType
        this.preservedSourceType = null

        const locale = resolveEditorLocale(this)
        const needsLocale = !isLocaleLoaded(locale)
        const needsMarkdown =
            (sourceType === 'markdown' || attrOutputType === 'markdown') && !isMarkdownLoaded()

        if (!needsLocale && !needsMarkdown) {
            this.mountEditor(sourceType)
            return
        }

        const token = ++this.mountToken
        void Promise.all([
            needsLocale ? ensureLocale(locale) : Promise.resolve(),
            needsMarkdown ? loadMarkdownModule() : Promise.resolve(),
        ]).then(() => {
            if (!this.isConnected || this.editor || token !== this.mountToken) return
            this.mountEditor(sourceType)
        })
    }

    private mountEditor(sourceType: InputFormat): void {
        if (this.editor) return
        this.refreshTranslator()

        const shell = new EditorUIShell({
            getOutputType: () => this.getOutputType(),
            isBasicPreset: () => this.getAttribute('toolbar-preset') === 'basic',
            isDisabled: () => this.formDisabled || this.hasAttribute('disabled'),
            getMaxLength: () => this.getMaxLength(),
            getMessage: (key, values) => this.getMessage(key, values),
            serialize: (type) => this.serializeFn(type),
            onSelectFromLibrary: (kind, replace) => {
                this.triggerMediaRequest(kind, { source: 'picker', replace })
            },
            onResetMedia: () => this.resetMedia(),
            onPendingChange: (pending, kind) => {
                this.pendingUploadCount = pending
                const uploading = pending > 0
                if (uploading) this.setAttribute('data-uploading', 'true')
                else this.removeAttribute('data-uploading')
                this.dispatchEvent(
                    new CustomEvent('editor-upload-state', {
                        bubbles: true,
                        composed: true,
                        detail: { uploading, pending, kind },
                    }),
                )
            },
        })
        this.shell = shell
        this.syncLayoutConstraints()
        this.syncToolbarCollapsedAttr()
        this.replaceChildren(shell.root)
        this.addEventListener('focusout', this.onFocusOutBound)
        this.addEventListener('click', this.onHostClickBound)
        this.observeDocumentLanguage()

        const extensions = buildExtensions({
            root: shell.root,
            canvas: shell.canvas,
            contentMount: shell.contentMount,
            bubbleElement: shell.bubbleElement,
            shouldShowBubble: shell.shouldShowBubble,
            getBubbleReference: shell.getBubbleReference,
            onBubbleShow: shell.onBubbleShow,
            onBubbleHide: shell.onBubbleHide,
            onDropFiles: (files, position) => {
                this.triggerMediaRequest(mediaBatchKind(files), {
                    source: 'drop',
                    files,
                    items: files,
                    position,
                })
            },
            getPlaceholder: () => this.getAttribute('placeholder')?.trim() || this.getMessage('placeholder'),
            t: (key, values) => this.getMessage(key, values),
        })

        const instance = new Editor({
            element: shell.contentMount,
            content: '',
            injectCSS: false,
            extensions,
            editorProps: {
                attributes: () => ({
                    class: 'editor-document',
                    role: 'textbox',
                    'aria-multiline': 'true',
                    ...this.textboxAttributes(),
                }),
                handleDOMEvents: {
                    paste: (view, event) =>
                        handleMediaPaste(
                            view,
                            event as ClipboardEvent,
                            {
                                uploadPasted: this.getAttribute('upload-pasted') !== 'false',
                                uploadRemoteImages:
                                    this.getAttribute('upload-remote-images') === 'true',
                            },
                            (kind, options) => this.triggerMediaRequest(kind, options),
                        ),
                    mousedown: (view, event) => {
                        const rootNode = view.root
                        const active =
                            rootNode instanceof Document || rootNode instanceof ShadowRoot
                                ? rootNode.activeElement
                                : null
                        if (
                            view.editable &&
                            event.button === 0 &&
                            active &&
                            this.contains(active) &&
                            active.closest('.editor-toolbar')
                        ) {
                            view.focus()
                        }
                        return false
                    },
                    click: (view, event) => {
                        const target = event.target as Element | null
                        if (view.editable && target?.closest('video, a[data-type="file"]')) {
                            event.preventDefault()
                            return false
                        }
                        if (view.editable && (event.metaKey || event.ctrlKey)) {
                            const link = target?.closest<HTMLAnchorElement>('a[href]:not([data-type="file"])')
                            const rawHref = link?.getAttribute('href')?.trim()
                            if (rawHref && isSafeLinkURL(rawHref)) {
                                event.preventDefault()
                                window.open(rawHref, '_blank', 'noopener,noreferrer')
                                return true
                            }
                        }
                        return false
                    },
                },
                handleClickOn: (view, _pos, node, nodePos, event, direct) => {
                    if (!direct || !(node.type.name in MEDIA_ICONS) || !view.editable) return false
                    if (node.type.name === 'file') event.preventDefault()
                    view.dispatch(
                        view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos)),
                    )
                    view.focus()
                    return true
                },
                handleKeyDown: (_view, event) => {
                    if (event.altKey && event.key === 'F10') {
                        const toolbar =
                            shell.root.querySelector<HTMLElement>('.editor-context-bar [role="toolbar"]') ??
                            shell.root.querySelector<HTMLElement>('.editor-toolbar')
                        toolbar?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
                        return true
                    }
                    const mod = (event.metaKey || event.ctrlKey) && !event.altKey
                    if (mod && !event.shiftKey && event.key.toLowerCase() === 'k') {
                        event.preventDefault()
                        return shell.openLinkShortcut()
                    }
                    if (
                        mod &&
                        event.key.toLowerCase() === 'f' &&
                        (event.shiftKey || shell.isFullscreen())
                    ) {
                        event.preventDefault()
                        return shell.openFindShortcut()
                    }
                    return false
                },
            },
            onUpdate: () => {
                const value = this.value
                this._value = value
                this.dirty = true
                if (this.hasAttribute('value')) {
                    this.replace(this.getAttribute('value') ?? '', undefined, { addToHistory: false })
                } else {
                    this.syncFormValue(value)
                    this.emit('input', value)
                }
                this.emit('value-changed', value)
                this.dispatchEvent(
                    new CustomEvent('editor-change', {
                        bubbles: true,
                        composed: true,
                        detail: { value, format: this.getOutputType() },
                    }),
                )
            },
            onTransaction: () => {
                if (this.rafId) return
                this.rafId = requestAnimationFrame(() => {
                    this.rafId = 0
                    this.shell?.syncState()
                })
            },
            onDestroy: () => {
                cancelAnimationFrame(this.rafId)
                this.rafId = 0
            },
        })

        this.editor = instance
        this.serializeFn = createSerializer(instance)
        shell.attachEditor(instance)

        this.replace(this._value ?? '', sourceType, { addToHistory: false })
        this.syncState()
        this.initialOutput ??= this.value

        if (!this.hasAttribute('value') && this._value !== this.value) {
            this.emit('input', this.value)
        }

        this.dispatchEvent(
            new CustomEvent('editor-ready', {
                bubbles: true,
                composed: true,
                detail: { value: this.value, format: this.getOutputType() },
            }),
        )
    }

    disconnectedCallback(): void {
        this.mountToken += 1
        queueMicrotask(() => {
            if (this.isConnected || (!this.editor && !this.shell)) return
            this.removeEventListener('focusout', this.onFocusOutBound)
            this.removeEventListener('click', this.onHostClickBound)
            this.docLangObserver?.disconnect()
            this.docLangObserver = null
            this.resetMedia()
            this.pendingUploadCount = 0
            this.removeAttribute('data-uploading')
            if (this.editor) {
                const rawOutput = this.getAttribute('output-type')
                if (rawOutput === 'html' || rawOutput === 'markdown') {
                    this._value = this.value
                    this.preservedSourceType = rawOutput
                    this._sourceType = rawOutput
                }
            }
            this.editor?.destroy()
            this.editor = null
            this.shell?.destroy()
            this.shell = null
        })
    }

    attributeChangedCallback(name: string, previous: string | null, value: string | null): void {
        if (previous === value || !this.editor) return

        if (name === 'lang') {
            const nextLocale = resolveEditorLocale(this)
            if (!isLocaleLoaded(nextLocale)) {
                void ensureLocale(nextLocale).then(() => {
                    if (this.isConnected && this.editor) this.applyLanguageChange()
                })
                return
            }
            this.applyLanguageChange()
            return
        }

        if (name === 'placeholder') {
            this.editor.view.dispatch(this.editor.state.tr.setMeta('addToHistory', false))
            return
        }

        if (name === 'max-height' || name === 'min-height') {
            this.syncLayoutConstraints()
            return
        }

        if (name === 'maxlength') {
            this.shell?.syncState()
            return
        }

        if (name === 'toolbar-preset') {
            this.shell?.onLanguageOrPresetChanged()
            return
        }

        if (name === 'toolbar-collapsed') {
            this.syncToolbarCollapsedAttr()
            return
        }

        if (name === 'output-type') {
            const nextType = this.getOutputType()
            const prevType: OutputFormat = previous === 'markdown' ? 'markdown' : 'html'
            const applyOutputTypeChange = () => {
                if (!this.editor) return
                const before = this.serializeFn(prevType)
                this.syncFormValue()
                this.shell?.syncState()
                const after = this.serializeFn(nextType)
                if (before !== after) {
                    if (!this.hasAttribute('value')) {
                        this.emit('input', after)
                        this.emit('change', after)
                    }
                    this.emit('value-changed', after)
                }
            }
            if (nextType === 'markdown' && !isMarkdownLoaded()) {
                void loadMarkdownModule().then(() => {
                    if (this.isConnected && this.editor) applyOutputTypeChange()
                })
                return
            }
            applyOutputTypeChange()
            return
        }

        if (name === 'input-type') {
            const nextInputType = this.getInputType()
            if (this.hasAttribute('value')) {
                const applyInput = () => {
                    if (!this.editor) return
                    this.replace(this.getAttribute('value') ?? '', nextInputType, {
                        addToHistory: false,
                    })
                }
                if (nextInputType === 'markdown' && !isMarkdownLoaded()) {
                    void loadMarkdownModule().then(() => {
                        if (this.isConnected && this.editor) applyInput()
                    })
                    return
                }
                applyInput()
            }
            return
        }

        if (name === 'value') {
            this.replace(this.getAttribute('value') ?? '', undefined, { addToHistory: false })
            return
        }

        this.syncState()
    }

    private getInputType(): InputFormat {
        return resolveContentFormat(this.getAttribute('input-type'), 'input-type')
    }

    private getOutputType(): OutputFormat {
        return resolveContentFormat(this.getAttribute('output-type'), 'output-type')
    }

    private getMaxLength(): number | null {
        const raw = this.getAttribute('maxlength')?.trim() ?? ''
        if (!raw) return null
        const parsed = Number.parseInt(raw, 10)
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null
    }

    get uploading(): boolean {
        return this.pendingUploadCount > 0
    }

    get pendingUploads(): number {
        return this.pendingUploadCount
    }

    private refreshTranslator(): void {
        const locale = resolveEditorLocale(this)
        this.resolvedLocale = locale
        this.getMessage = createTranslator(locale)
    }

    private applyLanguageChange(): void {
        if (!this.editor) return
        this.refreshTranslator()
        this.shell?.onLanguageOrPresetChanged()
        this.editor.createNodeViews()
        this.shell?.root
            .querySelector('.drag-handle')
            ?.setAttribute('aria-label', this.getMessage('dragBlock'))
        this.editor.view.setProps({ attributes: this.editor.options.editorProps.attributes })
        this.editor.view.dispatch(this.editor.state.tr.setMeta('addToHistory', false))
        this.syncFormValue()
    }

    private observeDocumentLanguage(): void {
        if (typeof MutationObserver === 'undefined' || !document.documentElement) return
        this.docLangObserver?.disconnect()
        this.docLangObserver = new MutationObserver(() => {
            if (!this.editor || this.hasAttribute('lang')) return
            const nextLocale = resolveEditorLocale(this)
            if (nextLocale !== this.resolvedLocale) {
                if (!isLocaleLoaded(nextLocale)) {
                    void ensureLocale(nextLocale).then(() => {
                        if (this.isConnected && this.editor) this.applyLanguageChange()
                    })
                    return
                }
                this.applyLanguageChange()
            }
        })
        this.docLangObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['lang'],
        })
    }

    private triggerMediaRequest(kind: MediaKind, options: MediaRequestOptions): void {
        this.shell?.setError('')
        const pendingKind = options.source === 'picker' ? 'media' : 'upload'
        this.shell?.setPending(1, pendingKind)
        requestMedia(this, kind, options)
            .catch((reason: unknown) => {
                const message = reason instanceof Error ? reason.message : String(reason)
                this.shell?.setError(message)
                this.dispatchEvent(
                    new CustomEvent('editor-error', {
                        bubbles: true,
                        composed: true,
                        detail: { message },
                    }),
                )
            })
            .finally(() => {
                this.shell?.setPending(-1, pendingKind)
            })
    }

    resetMedia(): void {
        this.mediaSession.abort()
        this.mediaSession = new AbortController()
        this.pendingRequests.clear()
    }

    private textboxAttributes(): Record<string, string> {
        const attrs: Record<string, string> = {
            'aria-label': this.getAttribute('aria-label') ?? this.getMessage('editContent'),
        }
        for (const name of [
            'aria-labelledby',
            'aria-describedby',
            'aria-invalid',
            'aria-errormessage',
        ]) {
            const val = this.getAttribute(name)
            if (val !== null) attrs[name] = val
        }
        if (this.hasAttribute('required') || this.getAttribute('aria-required') === 'true') {
            attrs['aria-required'] = 'true'
        }
        return attrs
    }

    private syncFormValue(precomputed?: string): void {
        if (!this.editor) return
        const missing =
            this.hasAttribute('required') && this.editor.isEditable && this.editor.isEmpty
        this.internals.setFormValue(precomputed ?? this.value)
        this.internals.setValidity(
            missing ? { valueMissing: true } : {},
            missing ? this.getMessage('requiredContent') : '',
            this.editor.view.dom,
        )
    }

    private syncState(): void {
        if (!this.editor) return
        const disabled = this.formDisabled || this.hasAttribute('disabled')
        const readonly = this.hasAttribute('readonly')
        if (disabled || readonly) this.resetMedia()

        this.editor.setEditable(!disabled && !readonly, false)
        this.editor.view.dom.setAttribute('aria-readonly', String(disabled || readonly))
        this.editor.view.dom.setAttribute('aria-disabled', String(disabled))
        this.editor.view.setProps({ attributes: this.editor.options.editorProps.attributes })
        this.syncFormValue()
        this.shell?.syncState()
    }

    private parseLengthAttr(name: string): string | null {
        const raw = this.getAttribute(name)?.trim() ?? ''
        if (!raw || raw.toLowerCase() === 'none') return null
        const normalized = /^\d+(?:\.\d+)?$/.test(raw) ? `${raw}px` : raw
        const valid =
            /^(?:\d+(?:\.\d+)?(?:px|rem|em|vh|dvh|svh|lvh|ch|%)|(?:min|max|clamp|calc)\([0-9a-zA-Z.%+\-*/,\s]+\))$/i.test(
                normalized,
            )
        return valid ? normalized : null
    }

    private parseMaxHeightAttr(): { mode: 'default' | 'explicit' | 'none'; value: string | null } {
        const raw = this.getAttribute('max-height')?.trim() ?? ''
        if (!raw) return { mode: 'default', value: null }
        if (raw.toLowerCase() === 'none') return { mode: 'none', value: null }
        const value = this.parseLengthAttr('max-height')
        return value ? { mode: 'explicit', value } : { mode: 'default', value: null }
    }

    private syncLayoutConstraints(): void {
        const { mode, value } = this.parseMaxHeightAttr()
        this.shell?.setLayoutConstraints({
            maxHeightMode: mode,
            maxHeight: value,
            minHeight: this.parseLengthAttr('min-height'),
        })
    }

    private syncToolbarCollapsedAttr(): void {
        if (!this.hasAttribute('toolbar-collapsed')) return
        const attr = this.getAttribute('toolbar-collapsed')
        this.shell?.setToolbarCollapsed(attr !== 'false', true)
    }

    get value(): string {
        this.shell?.flushSourceInput()
        return this.editor ? this.serializeFn(this.getOutputType()) : (this._value ?? '')
    }

    set value(next: string) {
        const normalized = next ?? ''
        if (this._value !== normalized || (this.editor && this.value !== normalized)) {
            this.replace(normalized, undefined, { addToHistory: false })
        }
    }

    private emit(type: string, value: string): void {
        const detail = type === 'value-changed' ? { value } : value
        this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }))
    }

    formDisabledCallback(disabled: boolean): void {
        this.formDisabled = disabled
        this.syncState()
    }

    formResetCallback(): void {
        if (!this.editor) return
        if (this.hasAttribute('value')) {
            this.emit('value-changed', this.initialOutput ?? '')
            this.shell?.onDocumentReplaced()
        } else {
            this.replace(this.initialSource, undefined, { addToHistory: false })
            this.emit('input', this.value)
            this.emit('change', this.value)
            this.dispatchEvent(new Event('blur'))
            this.emit('value-changed', this.value)
        }
        this.dirty = false
    }

    setContent(value: string, type: InputFormat = this.getInputType()): void {
        this.replace(value, type, { addToHistory: true })
    }

    replace(
        value: string,
        type: InputFormat = this.getInputType(),
        { addToHistory = true } = {},
    ): void {
        if (typeof value !== 'string') {
            throw new TypeError(this.getMessage('contentTypeError'))
        }
        const resolvedType = resolveContentFormat(type, 'input-type')
        this._value = value
        this._sourceType = resolvedType
        if (this.editor) {
            try {
                const outputType = this.getOutputType()
                const currentValue = this.serializeFn(outputType)
                const shouldResetMedia = value !== currentValue
                if (shouldResetMedia) {
                    this.resetMedia()
                }
                setEditorContent(this.editor, value, resolvedType, this.getMessage, addToHistory)
                this.syncFormValue()
                this.shell?.onDocumentReplaced()
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error)
                this.shell?.setError(message)
                this.dispatchEvent(
                    new CustomEvent('editor-error', {
                        bubbles: true,
                        composed: true,
                        detail: { message },
                    }),
                )
                throw error
            }
        }
    }

    /**
     * Resolve a pending `editor-upload` or `editor-media-select` request asynchronously
     * using the unified 2D array structure: Array<{ id, name, url, title, size, ext }>.
     */
    resolveRequest(requestId: string, files: unknown): boolean {
        const entry = this.pendingRequests.get(requestId)
        if (!entry) return false
        entry.resolve(files)
        return true
    }

    rejectRequest(requestId: string, error?: unknown): boolean {
        const entry = this.pendingRequests.get(requestId)
        if (!entry) return false
        entry.reject(error)
        return true
    }

    /**
     * Directly insert a 2D array of media file records at the current selection.
     */
    insertMedia(files: unknown, kind: MediaKind = 'file'): boolean {
        if (!this.editor?.isEditable) return false
        const nodes = normalizeFileRecords(files, kind, 'drop', this.getMessage)
        if (!nodes.length) return false
        const { from, to } = this.editor.state.selection
        return insertMediaNodes(this.editor, { from, to }, nodes)
    }

    clearStyles(clearBlockFormat = false): boolean {
        if (!this.editor?.isEditable) return false
        return clearFormatting(this.editor, { clearBlockFormat })
    }

    override focus(options?: FocusOptions): void {
        if (this.shell) this.shell.focus(options)
        else super.focus(options)
    }

    getHTML(): string {
        this.shell?.flushSourceInput()
        return this.editor?.getHTML() ?? ''
    }

    getMarkdown(): string {
        this.shell?.flushSourceInput()
        return this.editor ? this.serializeFn('markdown') : ''
    }

    getJSON(): Record<string, unknown> {
        this.shell?.flushSourceInput()
        return (this.editor?.getJSON() as Record<string, unknown>) ?? { type: 'doc', content: [] }
    }
}

if (!customElements.get('esoboy-editor')) {
    customElements.define('esoboy-editor', EsoboyEditorElement)
}
