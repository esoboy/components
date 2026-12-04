import { isDisabled } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'

let fileUid = 0

function formatBytes(bytes) {
    const n = Number(bytes) || 0
    if (n >= 1073741824) return `${(n / 1073741824).toFixed(1).replace(/\.0$/, '')} GB`
    if (n >= 1048576) return `${(n / 1048576).toFixed(1).replace(/\.0$/, '')} MB`
    if (n >= 1024) return `${(n / 1024).toFixed(1).replace(/\.0$/, '')} KB`
    return `${Math.round(n)} B`
}

function fileKind(type, name) {
    const mime = String(type ?? '').toLowerCase()
    const lowerName = String(name ?? '').toLowerCase()
    if (mime.startsWith('image/')) return 'image'
    if (mime.startsWith('video/')) return 'video'
    if (mime.startsWith('audio/')) return 'audio'
    if (mime.includes('pdf') || lowerName.endsWith('.pdf')) return 'pdf'
    return 'file'
}

function matchesAccept(file, accept) {
    const raw = String(accept ?? '').trim()
    if (!raw) return true
    const tokens = raw
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    if (!tokens.length) return true

    const mime = String(file.type ?? '').toLowerCase()
    const name = String(file.name ?? '').toLowerCase()

    return tokens.some((token) => {
        if (token === '*/*') return true
        if (token.startsWith('.')) return name.endsWith(token)
        if (token.endsWith('/*')) return mime.startsWith(token.slice(0, -1))
        return mime === token
    })
}

export function uiFileUpload(config = {}) {
    let dragDepth = 0
    let validator = null
    let onWindowDragReset = null

    return {
        multiple: Boolean(config.multiple),
        accept: String(config.accept ?? ''),
        maxSize: config.maxSize ? Number(config.maxSize) : null,
        maxFiles: config.maxFiles ? Number(config.maxFiles) : null,
        preview: config.preview !== false,
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        messages: config.messages ?? {},
        files: [],
        dragging: false,
        uploading: false,
        progress: 0,
        errorMessage: '',

        init() {
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => !this._hasAnyFile(),
                focusTarget: () => this.$refs.dropzone,
                message: this.messages.required ?? '',
            })
        },

        _bindDragReset() {
            if (onWindowDragReset || typeof window === 'undefined') return
            onWindowDragReset = () => {
                dragDepth = 0
                this.dragging = false
                this._unbindDragReset()
            }
            window.addEventListener('dragend', onWindowDragReset)
            window.addEventListener('drop', onWindowDragReset)
        },

        _unbindDragReset() {
            if (!onWindowDragReset || typeof window === 'undefined') return
            window.removeEventListener('dragend', onWindowDragReset)
            window.removeEventListener('drop', onWindowDragReset)
            onWindowDragReset = null
        },

        destroy() {
            this._unbindDragReset()
            this._revokeAll()
            validator?.destroy()
        },

        _isDisabled() {
            return this.disabled || isDisabled(this.$root)
        },

        _hasAnyFile() {
            if (this.files.length > 0) return true
            const existing = this.$root?.querySelectorAll(
                '[data-slot="file-upload-existing"] [data-slot="attachment"]',
            )
            return Boolean(existing && existing.length > 0)
        },

        _revokeAll() {
            for (const entry of this.files) {
                if (entry.previewUrl) {
                    try {
                        URL.revokeObjectURL(entry.previewUrl)
                    } catch {
                        // ignore revoke failures
                    }
                }
            }
        },

        _syncNativeInput(dispatchChange = false) {
            const input = this.$refs.input
            if (!input) return
            if (typeof DataTransfer !== 'undefined') {
                const dt = new DataTransfer()
                for (const entry of this.files) {
                    if (entry.file) dt.items.add(entry.file)
                }
                input.files = dt.files
            } else if (this.files.length === 0) {
                input.value = ''
            }
            if (dispatchChange) {
                input.dispatchEvent(new Event('change', { bubbles: true }))
            }
        },

        openPicker() {
            if (this._isDisabled()) return
            this.$refs.input?.click()
        },

        onDragEnter() {
            if (this._isDisabled()) return
            dragDepth += 1
            this.dragging = true
            this._bindDragReset()
        },

        onDragOver() {
            if (this._isDisabled()) return
            this.dragging = true
            this._bindDragReset()
        },

        onDragLeave() {
            dragDepth = Math.max(0, dragDepth - 1)
            if (dragDepth === 0) {
                this.dragging = false
                this._unbindDragReset()
            }
        },

        onDrop(event) {
            dragDepth = 0
            this.dragging = false
            this._unbindDragReset()
            if (this._isDisabled()) return
            const dropped = Array.from(event.dataTransfer?.files ?? [])
            if (!dropped.length) return
            this.addFiles(dropped, true)
        },

        onInputChange(event) {
            if (this._syncingInput) return
            const picked = Array.from(event.target?.files ?? [])
            if (!picked.length) return
            const accepted = this.addFiles(picked, false)
            if (accepted === false) {
                event.stopImmediatePropagation()
            }
        },

        addFiles(incoming, syncBackToInput = true) {
            this.errorMessage = ''
            const rejected = []
            const accepted = []

            for (const file of incoming) {
                if (!matchesAccept(file, this.accept)) {
                    rejected.push(
                        String(this.messages.type ?? 'Unsupported file: :name').replace(
                            ':name',
                            file.name,
                        ),
                    )
                    continue
                }
                if (this.maxSize && file.size > this.maxSize) {
                    rejected.push(
                        String(this.messages.size ?? 'File too large (:max): :name')
                            .replace(':max', formatBytes(this.maxSize))
                            .replace(':name', file.name),
                    )
                    continue
                }
                accepted.push(file)
            }

            if (accepted.length === 0) {
                if (rejected.length > 0) {
                    this.errorMessage = rejected[0]
                    this._syncingInput = true
                    try {
                        this._syncNativeInput(false)
                    } finally {
                        this._syncingInput = false
                    }
                }
                return false
            }

            let nextEntries = this.multiple ? [...this.files] : []
            let addedCount = 0

            const candidateFiles = this.multiple ? accepted : accepted.slice(0, 1)
            for (const file of candidateFiles) {
                if (this.multiple && this.maxFiles && nextEntries.length >= this.maxFiles) {
                    rejected.push(
                        String(this.messages.maxFiles ?? 'Max :max files').replace(
                            ':max',
                            String(this.maxFiles),
                        ),
                    )
                    break
                }

                if (!this.multiple && addedCount === 0) {
                    this._revokeAll()
                }

                const kind = fileKind(file.type, file.name)
                const previewUrl =
                    this.preview && kind === 'image' && typeof URL?.createObjectURL === 'function'
                        ? URL.createObjectURL(file)
                        : null
                const metaParts = [formatBytes(file.size)]
                if (file.type) metaParts.push(file.type)

                nextEntries.push({
                    id: `ui-file-${++fileUid}`,
                    file,
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    kind,
                    previewUrl,
                    meta: metaParts.join(' · '),
                })
                addedCount += 1
            }

            if (addedCount === 0) {
                if (rejected.length > 0) {
                    this.errorMessage = rejected[0]
                    this._syncingInput = true
                    try {
                        this._syncNativeInput(false)
                    } finally {
                        this._syncingInput = false
                    }
                }
                return false
            }

            if (rejected.length > 0) {
                this.errorMessage = rejected[0]
            }

            this.files = nextEntries
            if (this.files.length > 0) {
                validator?.clear()
            }

            if (syncBackToInput || this.multiple || rejected.length > 0) {
                this._syncingInput = true
                try {
                    this._syncNativeInput(syncBackToInput)
                } finally {
                    this._syncingInput = false
                }
            }

            this.$dispatch('ui-files-change', {
                files: this.files.map((entry) => entry.file),
            })
        },

        remove(index) {
            if (this._isDisabled()) return
            const target = this.files[index]
            if (!target) return
            if (target.previewUrl) {
                try {
                    URL.revokeObjectURL(target.previewUrl)
                } catch {
                    // ignore
                }
            }
            this.files = this.files.filter((_, idx) => idx !== index)
            this.errorMessage = ''
            this._syncingInput = true
            try {
                this._syncNativeInput(true)
            } finally {
                this._syncingInput = false
            }
            this.$dispatch('ui-file-remove', { file: target.file, name: target.name })
            this.$dispatch('ui-files-change', {
                files: this.files.map((entry) => entry.file),
            })
        },

        clear(dispatchChange = true) {
            if (this._isDisabled()) return
            this._revokeAll()
            this.files = []
            this.errorMessage = ''
            this.uploading = false
            this.progress = 0
            this._syncingInput = true
            try {
                this._syncNativeInput(dispatchChange)
            } finally {
                this._syncingInput = false
            }
            if (dispatchChange) {
                this.$dispatch('ui-files-change', { files: [] })
            }
        },

        onUploadStart() {
            this.uploading = true
            this.progress = 0
            this.errorMessage = ''
        },

        onUploadProgress(value) {
            const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
            this.uploading = true
            this.progress = pct
        },

        onUploadFinish() {
            this.uploading = false
            this.progress = 100
        },

        onUploadError() {
            this.uploading = false
            this.errorMessage = String(this.messages.failed ?? 'Upload failed')
        },

        onUploadCancel() {
            this.uploading = false
            this.progress = 0
        },
    }
}
