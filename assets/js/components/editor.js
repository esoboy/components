import { bindStepValidation } from '../core/form.js'

const MAX_ACTIVE_REQUESTS = 50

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

function unwrapEventPayload(detail) {
    if (
        Array.isArray(detail) &&
        detail.length > 0 &&
        typeof detail[0] === 'object' &&
        detail[0] !== null
    ) {
        return detail[0]
    }
    return detail && typeof detail === 'object' ? detail : null
}

function isEditorUpgraded(el) {
    if (!el) return false
    const tag = el.tagName?.toLowerCase()
    if (!tag || !tag.includes('-')) return true
    return typeof customElements === 'undefined' || Boolean(customElements.get(tag))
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

        init() {
            this._activeRequests = new Set()
            const initialValue = this.value
            const editor = this.$refs.editor

            const trackRequest = (requestId) => {
                if (!requestId) return
                this._activeRequests.add(requestId)
                this._lastRequestId = requestId
                while (this._activeRequests.size > MAX_ACTIVE_REQUESTS) {
                    const oldest = this._activeRequests.values().next().value
                    if (oldest === undefined) break
                    this._activeRequests.delete(oldest)
                }
            }

            const recentEmitted = new Set()
            const rememberEmitted = (val) => {
                recentEmitted.delete(val)
                recentEmitted.add(val)
                if (recentEmitted.size > 16) {
                    const oldest = recentEmitted.values().next().value
                    if (oldest !== undefined) recentEmitted.delete(oldest)
                }
            }

            const isEditorFocused = () => {
                if (!editor || typeof document === 'undefined') return false
                const active = document.activeElement
                return Boolean(active && (active === editor || editor.contains(active)))
            }

            const syncValueToEditor = (next) => {
                if (destroyed || !editor) return
                const normalized = String(next ?? '')
                if (normalized === this._lastEditorValue) return
                if (!isEditorUpgraded(editor)) return
                if (isEditorFocused() && recentEmitted.has(normalized)) {
                    return
                }
                if (editor.value !== normalized) {
                    editor.value = normalized
                    this._lastEditorValue = String(editor.value ?? normalized)
                } else {
                    this._lastEditorValue = normalized
                }
            }

            const initialDescribedBy = editor?.getAttribute('aria-describedby') ?? ''

            const onEditorValue = (event, { emitChange = true } = {}) => {
                const next =
                    typeof event.detail === 'string'
                        ? event.detail
                        : typeof event.detail?.value === 'string'
                          ? event.detail.value
                          : String(editor?.value ?? '')
                this._lastEditorValue = next
                rememberEmitted(next)
                if (next === this.value) return
                this.value = next
                if (emitChange) {
                    this.$dispatch('change', { value: next })
                }
            }

            const onEditorUpload = (event) => {
                const detail = event.detail
                if (!detail) return
                if (this.editorId) detail.editorId = this.editorId
                trackRequest(detail.requestId)
                if (this.hasUploadListener) {
                    detail.handled = true
                    event.preventDefault()
                }
                if (this.uploadEvent) {
                    detail.handled = true
                    event.preventDefault()
                    window.dispatchEvent(
                        new CustomEvent(this.uploadEvent, {
                            bubbles: true,
                            composed: true,
                            cancelable: true,
                            detail,
                        }),
                    )
                }
            }

            const onEditorMediaSelect = (event) => {
                const detail = event.detail
                if (!detail) return
                if (this.editorId) detail.editorId = this.editorId
                trackRequest(detail.requestId)
                if (this.hasMediaListener) {
                    detail.handled = true
                    event.preventDefault()
                }
                if (this.mediaSelectEvent) {
                    detail.handled = true
                    event.preventDefault()
                    window.dispatchEvent(
                        new CustomEvent(this.mediaSelectEvent, {
                            bubbles: true,
                            composed: true,
                            cancelable: true,
                            detail,
                        }),
                    )
                }
            }

            const onMediaResolved = (event) => {
                const payload = unwrapEventPayload(event.detail)
                if (!payload || !editor) return
                const requestId = this._matchRequestId(payload)
                if (!requestId) return
                const files = payload.files ?? payload.data ?? payload.items
                this._activeRequests.delete(requestId)
                if (typeof editor.resolveRequest === 'function') {
                    editor.resolveRequest(requestId, files)
                }
            }

            const onMediaRejected = (event) => {
                const payload = unwrapEventPayload(event.detail)
                if (!payload || !editor) return
                const requestId = this._matchRequestId(payload)
                if (!requestId) return
                this._activeRequests.delete(requestId)
                if (typeof editor.rejectRequest === 'function') {
                    editor.rejectRequest(requestId, payload.message ?? payload.error)
                }
            }

            const syncAttr = (name, value) => {
                if (value !== null && value !== '') {
                    if (editor.getAttribute(name) !== value) {
                        editor.setAttribute(name, value)
                    }
                } else if (editor.hasAttribute(name)) {
                    editor.removeAttribute(name)
                }
            }

            const syncBoolAttr = (name, active) => {
                if (active) {
                    if (!editor.hasAttribute(name)) editor.setAttribute(name, '')
                } else if (editor.hasAttribute(name)) {
                    editor.removeAttribute(name)
                }
            }

            const resolveDescribedBy = (host) => {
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
            }

            const syncOuterStateToHost = (mutations) => {
                if (!editor) return
                const host = this.$el
                const invalid =
                    host.hasAttribute('data-invalid') ||
                    host.getAttribute('aria-invalid') === 'true'
                const disabled = host.hasAttribute('data-disabled')
                const readonly = host.hasAttribute('data-readonly')
                const required = host.hasAttribute('data-required')
                const describedBy = resolveDescribedBy(host)

                syncAttr('aria-invalid', invalid ? 'true' : null)
                syncAttr('aria-describedby', describedBy)
                syncAttr('aria-required', required ? 'true' : null)
                syncBoolAttr('disabled', disabled)
                syncBoolAttr('readonly', readonly)

                const changed = mutations ? new Set(mutations.map((m) => m.attributeName)) : null
                for (const [dataAttr, editorAttr] of CONFIG_ATTR_MAP) {
                    if (changed) {
                        if (changed.has(dataAttr)) {
                            syncAttr(editorAttr, host.getAttribute(dataAttr))
                        }
                    } else if (host.hasAttribute(dataAttr)) {
                        syncAttr(editorAttr, host.getAttribute(dataAttr))
                    }
                }
            }

            const onEditorUploadState = (event) => {
                const active = Boolean(event.detail?.uploading)
                this.uploading = active
                if (active) this.$el.setAttribute('data-uploading', '')
                else this.$el.removeAttribute('data-uploading')
            }

            const onEditorReady = (event) => {
                const editorVal =
                    typeof event.detail?.value === 'string'
                        ? event.detail.value
                        : String(editor?.value ?? '')
                this._lastEditorValue = editorVal
                if (this.value !== editorVal && (this.value !== initialValue || editorVal === '')) {
                    syncValueToEditor(this.value)
                    return
                }
                onEditorValue(event, { emitChange: false })
            }

            if (editor) {
                const listen = (target, type, fn) => {
                    target.addEventListener(type, fn)
                    this._cleanups.push(() => target.removeEventListener(type, fn))
                }
                listen(editor, 'value-changed', onEditorValue)
                listen(editor, 'editor-ready', onEditorReady)
                listen(editor, 'editor-upload', onEditorUpload)
                listen(editor, 'editor-media-select', onEditorMediaSelect)
                listen(editor, 'editor-upload-state', onEditorUploadState)
                listen(window, this.resolvedEvent, onMediaResolved)
                listen(window, this.rejectedEvent, onMediaRejected)

                this.uploading = Boolean(editor.uploading)
                if (this.uploading) this.$el.setAttribute('data-uploading', '')

                syncOuterStateToHost()
                if (isEditorUpgraded(editor)) {
                    const currentEditorVal = String(editor.value ?? '')
                    if (this.value === initialValue && currentEditorVal !== '') {
                        this._lastEditorValue = currentEditorVal
                    }
                    this.$nextTick(() => {
                        if (this.value !== initialValue || this._lastEditorValue === null) {
                            syncValueToEditor(this.value)
                        }
                    })
                } else if (typeof customElements?.whenDefined === 'function') {
                    const tag = editor.tagName.toLowerCase()
                    customElements.whenDefined(tag).then(() => {
                        if (!destroyed) syncValueToEditor(this.value)
                    })
                }
                if (typeof MutationObserver !== 'undefined') {
                    this._observer = new MutationObserver((mutations) =>
                        syncOuterStateToHost(mutations),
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
                syncValueToEditor(next)
            })

            this._validator = bindStepValidation(this.$el, {
                required: this.required,
                isEmpty: () => isEditorEmpty(this.value),
                focusTarget: () => editor ?? this.$el,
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
            for (const cleanup of this._cleanups) cleanup()
            this._cleanups = []
            this._activeRequests?.clear()
        },
    }
}
