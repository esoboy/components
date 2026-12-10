import { unwrapPayload } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'

const MAX_ACTIVE_REQUESTS = 50
const ECHO_GUARD_TTL_MS = 1500

function isEditorEmpty(value) {
    const raw = String(value ?? '').trim()
    if (raw === '') return true
    if (/<(?:img|video|audio|iframe|hr|table)\b|data-attachment|!\[/i.test(raw)) {
        return false
    }
    const text = raw
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;|&#160;/gi, ' ')
        .trim()
    return text === ''
}

function isEditorUpgraded(el) {
    if (!el) return false
    const tag = el.tagName?.toLowerCase()
    if (!tag || !tag.includes('-')) return true
    return typeof customElements === 'undefined' || Boolean(customElements.get(tag))
}

function syncElementAttr(el, name, value) {
    if (value !== null && value !== '') {
        if (el.getAttribute(name) !== value) el.setAttribute(name, value)
    } else if (el.hasAttribute(name)) {
        el.removeAttribute(name)
    }
}

function syncElementBoolAttr(el, name, active) {
    if (active) {
        if (!el.hasAttribute(name)) el.setAttribute(name, '')
    } else if (el.hasAttribute(name)) {
        el.removeAttribute(name)
    }
}

const CONFIG_ATTR_MAP = [
    ['data-input-type', 'input-type'],
    ['data-output-type', 'output-type'],
    ['data-toolbar-preset', 'toolbar-preset'],
    ['data-max-height', 'max-height'],
    ['data-min-height', 'min-height'],
    ['data-placeholder', 'placeholder'],
    ['data-toolbar-collapsed', 'toolbar-collapsed'],
    ['data-maxlength', 'maxlength'],
    ['data-upload-pasted', 'upload-pasted'],
    ['data-upload-remote-images', 'upload-remote-images'],
    ['data-lang', 'lang'],
    ['data-aria-label', 'aria-label'],
    ['data-aria-labelledby', 'aria-labelledby'],
    ['data-aria-errormessage', 'aria-errormessage'],
]

export function uiEditor(config = {}) {
    let destroyed = false
    let initialDescribedBy = ''
    const recentEmitted = new Map()

    const pruneEchoes = (now = Date.now()) => {
        for (const [val, ts] of recentEmitted) {
            if (now - ts > ECHO_GUARD_TTL_MS) recentEmitted.delete(val)
        }
    }

    const rememberEmitted = (val) => {
        const now = Date.now()
        pruneEchoes(now)
        recentEmitted.delete(val)
        recentEmitted.set(val, now)
        while (recentEmitted.size > 6) {
            const oldest = recentEmitted.keys().next().value
            if (oldest === undefined) break
            recentEmitted.delete(oldest)
        }
    }

    return {
        value: String(config.value ?? ''),
        uploading: false,
        required: Boolean(config.required),
        editorId: config.editorId ?? null,
        uploadEvent: config.uploadEvent ?? null,
        mediaSelectEvent: config.mediaSelectEvent ?? null,
        resolvedEvent: config.resolvedEvent ?? 'editor-media-resolved',
        rejectedEvent: config.rejectedEvent ?? 'editor-media-rejected',
        hasUploadListener: Boolean(config.hasUploadListener),
        hasMediaListener: Boolean(config.hasMediaListener),
        _lastEditorValue: null,
        _activeRequests: null,
        _lastRequestId: null,
        _validator: null,
        _observer: null,
        _cleanups: [],

        _editor() {
            return this.$refs?.editor ?? null
        },

        _isEditorFocused() {
            const editor = this._editor()
            if (!editor || typeof document === 'undefined') return false
            const active = document.activeElement
            return Boolean(active && (active === editor || editor.contains(active)))
        },

        _trackRequest(requestId) {
            if (!requestId) return
            this._activeRequests.add(requestId)
            this._lastRequestId = requestId
            while (this._activeRequests.size > MAX_ACTIVE_REQUESTS) {
                const oldest = this._activeRequests.values().next().value
                if (oldest === undefined) break
                this._activeRequests.delete(oldest)
            }
        },

        _syncValueToEditor(next) {
            const editor = this._editor()
            if (destroyed || !editor) return
            const normalized = String(next ?? '')
            if (normalized === this._lastEditorValue) return
            if (!isEditorUpgraded(editor)) return
            pruneEchoes()
            if (this._isEditorFocused() && recentEmitted.has(normalized)) {
                return
            }
            if (editor.value !== normalized) {
                editor.value = normalized
                this._lastEditorValue = String(editor.value ?? normalized)
            } else {
                this._lastEditorValue = normalized
            }
        },

        _resolveDescribedBy(host, editor) {
            if (host.hasAttribute('aria-describedby')) {
                return host.getAttribute('aria-describedby')
            }
            const tokens = initialDescribedBy.split(/\s+/).filter(Boolean)
            const field = host.closest('[data-slot="field"]')
            if (field) {
                const descId = field.querySelector('[data-slot="field-description"][id]')?.id
                const errorId = field.querySelector('[data-slot="field-error"][id]')?.id
                if (descId && !tokens.includes(descId)) tokens.push(descId)
                if (errorId) {
                    if (!tokens.includes(errorId)) tokens.push(errorId)
                } else if (editor.id) {
                    const idx = tokens.indexOf(`${editor.id}-error`)
                    if (idx !== -1) tokens.splice(idx, 1)
                }
            }
            return tokens.length > 0 ? tokens.join(' ') : null
        },

        _syncOuterState(mutations = null) {
            const editor = this._editor()
            const host = this.$el
            if (!editor || !host) return
            const invalid =
                host.hasAttribute('data-invalid') || host.getAttribute('aria-invalid') === 'true'
            syncElementAttr(editor, 'aria-invalid', invalid ? 'true' : null)
            syncElementAttr(editor, 'aria-describedby', this._resolveDescribedBy(host, editor))
            syncElementAttr(
                editor,
                'aria-required',
                host.hasAttribute('data-required') ? 'true' : null,
            )
            syncElementBoolAttr(editor, 'disabled', host.hasAttribute('data-disabled'))
            syncElementBoolAttr(editor, 'readonly', host.hasAttribute('data-readonly'))

            const changed = mutations ? new Set(mutations.map((m) => m.attributeName)) : null
            for (const [dataAttr, editorAttr] of CONFIG_ATTR_MAP) {
                if (changed) {
                    if (changed.has(dataAttr)) {
                        syncElementAttr(editor, editorAttr, host.getAttribute(dataAttr))
                    }
                } else if (host.hasAttribute(dataAttr)) {
                    syncElementAttr(editor, editorAttr, host.getAttribute(dataAttr))
                }
            }
        },

        _forwardMediaRequest(event, hasListener, eventName) {
            const detail = event.detail
            if (!detail) return
            if (this.editorId) detail.editorId = this.editorId
            this._trackRequest(detail.requestId)
            if (hasListener) {
                detail.handled = true
                event.preventDefault()
            }
            if (eventName) {
                detail.handled = true
                event.preventDefault()
                window.dispatchEvent(
                    new CustomEvent(eventName, {
                        bubbles: true,
                        composed: true,
                        cancelable: true,
                        detail,
                    }),
                )
            }
        },

        init() {
            this._activeRequests = new Set()
            const initialValue = this.value
            const editor = this._editor()
            initialDescribedBy = editor?.getAttribute('aria-describedby') ?? ''

            const onEditorValue = (event, { emitChange = true } = {}) => {
                const currentEditor = this._editor()
                const next =
                    typeof event.detail === 'string'
                        ? event.detail
                        : typeof event.detail?.value === 'string'
                          ? event.detail.value
                          : String(currentEditor?.value ?? '')
                this._lastEditorValue = next
                rememberEmitted(next)
                if (next === this.value) return
                this.value = next
                if (emitChange) {
                    this.$dispatch('change', { value: next })
                }
            }

            const onMediaEvent = (kind) => (event) => {
                const payload = unwrapPayload(event.detail)
                const currentEditor = this._editor()
                if (!currentEditor || !Object.keys(payload).length) return
                const requestId = this._matchRequestId(payload)
                if (!requestId) return
                this._activeRequests.delete(requestId)
                if (kind === 'resolved') {
                    currentEditor.resolveRequest?.(
                        requestId,
                        payload.files ?? payload.data ?? payload.items,
                    )
                } else {
                    currentEditor.rejectRequest?.(requestId, payload.message ?? payload.error)
                }
            }

            const onEditorUploadState = (event) => {
                const active = Boolean(event.detail?.uploading)
                this.uploading = active
                this.$el?.toggleAttribute('data-uploading', active)
            }

            const onEditorReady = (event) => {
                const currentEditor = this._editor()
                const editorVal =
                    typeof event.detail?.value === 'string'
                        ? event.detail.value
                        : String(currentEditor?.value ?? '')
                this._lastEditorValue = editorVal
                if (this.value !== editorVal && (this.value !== initialValue || editorVal === '')) {
                    this._syncValueToEditor(this.value)
                    return
                }
                onEditorValue(event, { emitChange: false })
            }

            const onEditorFocusOut = (event) => {
                const currentEditor = this._editor()
                if (currentEditor && !currentEditor.contains(event.relatedTarget)) {
                    recentEmitted.clear()
                }
            }

            if (editor) {
                const listen = (target, type, fn) => {
                    target.addEventListener(type, fn)
                    this._cleanups.push(() => target.removeEventListener(type, fn))
                }
                listen(editor, 'value-changed', onEditorValue)
                listen(editor, 'editor-ready', onEditorReady)
                listen(editor, 'editor-upload', (e) =>
                    this._forwardMediaRequest(e, this.hasUploadListener, this.uploadEvent),
                )
                listen(editor, 'editor-media-select', (e) =>
                    this._forwardMediaRequest(e, this.hasMediaListener, this.mediaSelectEvent),
                )
                listen(editor, 'editor-upload-state', onEditorUploadState)
                listen(editor, 'focusout', onEditorFocusOut)
                listen(window, this.resolvedEvent, onMediaEvent('resolved'))
                listen(window, this.rejectedEvent, onMediaEvent('rejected'))

                this.uploading = Boolean(editor.uploading)
                if (this.uploading) this.$el.setAttribute('data-uploading', '')

                this._syncOuterState()
                if (isEditorUpgraded(editor)) {
                    const currentEditorVal = String(editor.value ?? '')
                    if (this.value === initialValue && currentEditorVal !== '') {
                        this._lastEditorValue = currentEditorVal
                    }
                    this.$nextTick(() => {
                        if (
                            !destroyed &&
                            (this.value !== initialValue || this._lastEditorValue === null)
                        ) {
                            this._syncValueToEditor(this.value)
                        }
                    })
                } else if (typeof customElements?.whenDefined === 'function') {
                    const tag = editor.tagName.toLowerCase()
                    customElements.whenDefined(tag).then(() => {
                        if (!destroyed) this._syncValueToEditor(this.value)
                    })
                }
                if (typeof MutationObserver !== 'undefined') {
                    this._observer = new MutationObserver((mutations) =>
                        this._syncOuterState(mutations),
                    )
                    this._observer.observe(this.$el, {
                        attributes: true,
                        attributeFilter: [
                            'data-invalid',
                            'aria-invalid',
                            'aria-describedby',
                            'data-disabled',
                            'data-readonly',
                            'data-required',
                            ...CONFIG_ATTR_MAP.map(([dataAttr]) => dataAttr),
                        ],
                    })
                }
            }

            this.$watch('value', (next) => {
                if (!isEditorEmpty(next)) this._validator?.clear()
                this._syncValueToEditor(next)
            })

            this._validator = bindStepValidation(this.$el, {
                required: this.required,
                isEmpty: () => isEditorEmpty(this.value),
                focusTarget: () => this._editor() ?? this.$el,
                message: String(config.requiredMessage ?? ''),
            })
        },

        _matchRequestId(payload) {
            if (payload.requestId && this._activeRequests?.has(payload.requestId)) {
                return payload.requestId
            }
            if (
                !payload.requestId &&
                payload.editorId &&
                this.editorId &&
                payload.editorId === this.editorId &&
                this._lastRequestId &&
                this._activeRequests?.has(this._lastRequestId)
            ) {
                return this._lastRequestId
            }
            return null
        },

        insertMedia(files, kind = 'file') {
            return this.$refs.editor?.insertMedia?.(files, kind) ?? false
        },

        getHTML() {
            return this.$refs.editor?.getHTML?.() ?? ''
        },

        getMarkdown() {
            return this.$refs.editor?.getMarkdown?.() ?? ''
        },

        destroy() {
            destroyed = true
            this._validator?.destroy()
            this._observer?.disconnect()
            this._observer = null
            for (const cleanup of this._cleanups) cleanup()
            this._cleanups = []
            this._activeRequests?.clear()
            recentEmitted.clear()
        },
    }
}
