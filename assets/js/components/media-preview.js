import { uiDialog } from '../core/overlay.js'

export function uiMediaPreview(config = {}) {
    const dialog = uiDialog({ open: false, modal: true, dismissible: true })
    const configuredCount = Number.isFinite(Number(config.count)) ? Number(config.count) : null
    let destroyed = false
    let boundKeydown = null
    let stagePointerDown = false
    let boundPanelEl = null
    let onPanelPointerDown = null

    return {
        ...dialog,
        count: configuredCount ?? 0,
        index: Number.isFinite(Number(config.index)) ? Number(config.index) : 0,
        scale: 1,
        rotation: 0,

        _bindStagePointerDown() {
            const panel = this.$refs.panel
            if (panel === boundPanelEl) return
            if (boundPanelEl && onPanelPointerDown) {
                boundPanelEl.removeEventListener('pointerdown', onPanelPointerDown)
            }
            boundPanelEl = panel ?? null
            if (!boundPanelEl) return
            onPanelPointerDown = (event) => {
                stagePointerDown = event.target === this.$refs.stage
            }
            boundPanelEl.addEventListener('pointerdown', onPanelPointerDown)
        },

        _unbindStagePointerDown() {
            if (boundPanelEl && onPanelPointerDown) {
                boundPanelEl.removeEventListener('pointerdown', onPanelPointerDown)
            }
            boundPanelEl = null
            onPanelPointerDown = null
            stagePointerDown = false
        },

        init() {
            dialog.init.call(this)
            this.$nextTick(() => {
                if (destroyed) return
                this.count = this._liveCount()
                this._syncStage()
                this._bindStagePointerDown()
                this.$watch('open', (isOpen) => {
                    if (destroyed) return
                    if (isOpen) {
                        this._syncStage()
                        this._bindStagePointerDown()
                        this._bindKeydown()
                    } else {
                        this._unbindKeydown()
                    }
                })
                if (this.open) this._bindKeydown()
            })
        },

        _bindKeydown() {
            if (boundKeydown || typeof window === 'undefined') return
            boundKeydown = (event) => this.onKeydown(event)
            window.addEventListener('keydown', boundKeydown)
        },

        _unbindKeydown() {
            if (!boundKeydown || typeof window === 'undefined') return
            window.removeEventListener('keydown', boundKeydown)
            boundKeydown = null
        },

        _mediaElements() {
            const container = this.$refs.stage ?? this.$refs.panel
            if (!container) return []
            return Array.from(container.querySelectorAll('[data-slot="media-preview-media"]'))
        },

        _liveCount() {
            const domCount = this._mediaElements().length
            return domCount > 0 ? domCount : (configuredCount ?? 0)
        },

        _currentMedia() {
            return this._mediaElements()[this.index] ?? null
        },

        _syncStage() {
            const items = this._mediaElements()
            const transform = `scale(${this.scale}) rotate(${this.rotation}deg)`
            items.forEach((el, idx) => {
                const active = idx === this.index
                el.hidden = !active
                if (el.tagName === 'IMG') {
                    el.style.transform = active ? transform : ''
                }
            })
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

        openAt(idx = 0, trigger = null, event = null) {
            const total = this._liveCount()
            if (!total) return
            this.count = total
            const parsed = Number(idx)
            const safeIdx = Number.isFinite(parsed) ? parsed : 0
            this.index = Math.max(0, Math.min(total - 1, safeIdx))
            this.resetTransform()
            this._syncStage()
            this.show(trigger, event)
        },

        close() {
            const wasOpen = this.open
            this._unbindKeydown()
            this._pauseActiveMedia()
            this.hide()
            if (!wasOpen && this.$refs.panel?.open) {
                this._sync(false)
            }
        },

        onBackdropClick(event) {
            if (event.target === this.$refs.stage) {
                const startedOnStage = stagePointerDown
                stagePointerDown = false
                if (boundPanelEl && event.detail > 0 && !startedOnStage) return
                this.close()
                return
            }
            stagePointerDown = false
            dialog.onBackdropClick.call(this, event)
        },

        onNativeClose() {
            this._unbindKeydown()
            this._pauseActiveMedia()
            dialog.onNativeClose.call(this)
        },

        onKeydown(event) {
            if (!this.open || event.ctrlKey || event.metaKey || event.altKey) return
            if (event.__uiMediaPreviewHandled) return
            event.__uiMediaPreviewHandled = true
            const activeTag = document.activeElement?.tagName
            const inMediaControl = activeTag === 'VIDEO' || activeTag === 'AUDIO'

            if (event.key === 'ArrowRight' && !inMediaControl) {
                event.preventDefault()
                this.next()
            } else if (event.key === 'ArrowLeft' && !inMediaControl) {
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
            const total = this._liveCount()
            this.count = total
            if (total <= 1) return
            this._pauseActiveMedia()
            this.index = (this.index + 1) % total
            this.resetTransform()
            this._syncStage()
        },

        prev() {
            const total = this._liveCount()
            this.count = total
            if (total <= 1) return
            this._pauseActiveMedia()
            this.index = (this.index - 1 + total) % total
            this.resetTransform()
            this._syncStage()
        },

        zoomIn() {
            if (!this.isImage) return
            this.scale = Math.min(4, Math.round((this.scale + 0.25) * 100) / 100)
            this._syncStage()
        },

        zoomOut() {
            if (!this.isImage) return
            this.scale = Math.max(0.5, Math.round((this.scale - 0.25) * 100) / 100)
            this._syncStage()
        },

        rotateRight() {
            if (!this.isImage) return
            this.rotation = (this.rotation + 90) % 360
            this._syncStage()
        },

        resetTransform() {
            this.scale = 1
            this.rotation = 0
            this._syncStage()
        },

        destroy() {
            destroyed = true
            this._unbindKeydown()
            this._unbindStagePointerDown()
            this._pauseActiveMedia()
            dialog.destroy.call(this)
        },
    }
}
