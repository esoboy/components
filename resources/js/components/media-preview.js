import { uiDialog } from '../core/overlay.js'

export function uiMediaPreview(config = {}) {
    const dialog = uiDialog({ open: false, modal: true, dismissible: true })
    const configuredCount = Number.isFinite(Number(config.count)) ? Number(config.count) : null

    return {
        ...dialog,
        count: configuredCount ?? 0,
        index: Number(config.index ?? 0),
        scale: 1,
        rotation: 0,

        init() {
            dialog.init.call(this)
            this.$nextTick(() => {
                if (configuredCount === null) {
                    this.count = this._mediaElements().length
                }
            })
        },

        _mediaElements() {
            const container = this.$refs.stage ?? this.$refs.panel
            if (!container) return []
            return Array.from(container.querySelectorAll('[data-slot="media-preview-media"]'))
        },

        _currentMedia() {
            return this._mediaElements()[this.index] ?? null
        },

        _pauseActiveMedia() {
            for (const media of this._mediaElements()) {
                if (typeof media.pause === 'function') {
                    media.pause()
                }
            }
        },

        get isImage() {
            void this.index
            const el = this._currentMedia()
            return !el || el.tagName === 'IMG'
        },

        get transformStyle() {
            return { transform: `scale(${this.scale}) rotate(${this.rotation}deg)` }
        },

        openAt(idx = 0) {
            const total = this.count || this._mediaElements().length
            if (!total) return
            this.count = total
            this.index = Math.max(0, Math.min(total - 1, Number(idx)))
            this.resetTransform()
            this.show()
        },

        close() {
            this._pauseActiveMedia()
            this.hide()
        },

        onBackdropClick(event) {
            if (event.target === this.$refs.stage) {
                this.close()
                return
            }
            dialog.onBackdropClick.call(this, event)
        },

        onNativeClose() {
            this._pauseActiveMedia()
            dialog.onNativeClose.call(this)
        },

        onKeydown(event) {
            if (!this.open) return
            if (event.key === 'ArrowRight') {
                event.preventDefault()
                this.next()
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault()
                this.prev()
            } else if (this.isImage && (event.key === '+' || event.key === '=')) {
                event.preventDefault()
                this.zoomIn()
            } else if (this.isImage && event.key === '-') {
                event.preventDefault()
                this.zoomOut()
            } else if (this.isImage && (event.key === 'r' || event.key === 'R')) {
                event.preventDefault()
                this.rotateRight()
            }
        },

        next() {
            const total = this.count || this._mediaElements().length
            if (total <= 1) return
            this._pauseActiveMedia()
            this.index = (this.index + 1) % total
            this.resetTransform()
        },

        prev() {
            const total = this.count || this._mediaElements().length
            if (total <= 1) return
            this._pauseActiveMedia()
            this.index = (this.index - 1 + total) % total
            this.resetTransform()
        },

        zoomIn() {
            if (!this.isImage) return
            this.scale = Math.min(4, Math.round((this.scale + 0.25) * 100) / 100)
        },

        zoomOut() {
            if (!this.isImage) return
            this.scale = Math.max(0.5, Math.round((this.scale - 0.25) * 100) / 100)
        },

        rotateRight() {
            if (!this.isImage) return
            this.rotation = (this.rotation + 90) % 360
        },

        resetTransform() {
            this.scale = 1
            this.rotation = 0
        },

        destroy() {
            this._pauseActiveMedia()
            dialog.destroy.call(this)
        },
    }
}
