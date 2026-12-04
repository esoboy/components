import { isRtl } from '../core/dom.js'

export function uiResizable(config = {}) {
    return {
        direction: config.direction === 'vertical' ? 'vertical' : 'horizontal',
        sizes: [],
        draggingIndex: -1,
        _root: null,
        _dragState: null,

        init() {
            this._root = this.$el
            this._initSizes()
        },

        _isRtl() {
            return isRtl(this._root)
        },

        _panels() {
            if (!this._root) return []
            return Array.from(this._root.children).filter(
                (el) => el instanceof HTMLElement && el.dataset.slot === 'resizable-panel',
            )
        },

        _initSizes() {
            const panels = this._panels()
            if (!panels.length) return
            const explicit = panels.map((p) => {
                const raw = Number.parseFloat(p.dataset.defaultSize ?? '')
                return Number.isFinite(raw) ? raw : null
            })
            const assignedSum = explicit.reduce((acc, v) => acc + (v ?? 0), 0)
            const autoCount = explicit.filter((v) => v === null).length
            const autoSize = autoCount > 0 ? Math.max(0, 100 - assignedSum) / autoCount : 0

            this.sizes = explicit.map((v) => (v === null ? autoSize : v))
            const total = this.sizes.reduce((acc, v) => acc + v, 0)
            if (total > 0 && Math.abs(total - 100) > 0.01) {
                this.sizes = this.sizes.map((v) => (v / total) * 100)
            }
            this._applySizes()
        },

        _bounds(panel) {
            const min = Number.parseFloat(panel.dataset.minSize ?? '10')
            const max = Number.parseFloat(panel.dataset.maxSize ?? '90')
            return {
                min: Number.isFinite(min) ? min : 10,
                max: Number.isFinite(max) ? max : 90,
            }
        },

        _applySizes() {
            const panels = this._panels()
            panels.forEach((panel, index) => {
                const size = this.sizes[index]
                if (typeof size === 'number') {
                    panel.style.flex = `${size} 1 0%`
                    panel.dataset.panelSize = String(Math.round(size * 10) / 10)
                }
            })
        },

        _handlePair(handleEl) {
            const panels = this._panels()
            let prev = handleEl.previousElementSibling
            while (prev && prev.dataset?.slot !== 'resizable-panel') {
                prev = prev.previousElementSibling
            }
            let next = handleEl.nextElementSibling
            while (next && next.dataset?.slot !== 'resizable-panel') {
                next = next.nextElementSibling
            }
            const leftIndex = panels.indexOf(prev)
            const rightIndex = panels.indexOf(next)
            if (leftIndex === -1 || rightIndex === -1) return null
            return { panels, leftIndex, rightIndex }
        },

        _resizePair(panels, leftIndex, rightIndex, deltaPercent) {
            const leftBounds = this._bounds(panels[leftIndex])
            const rightBounds = this._bounds(panels[rightIndex])
            const sum = this.sizes[leftIndex] + this.sizes[rightIndex]
            const minLeft = Math.max(leftBounds.min, sum - rightBounds.max)
            const maxLeft = Math.min(leftBounds.max, sum - rightBounds.min)
            const nextLeft = Math.min(
                maxLeft,
                Math.max(minLeft, this.sizes[leftIndex] + deltaPercent),
            )
            this.sizes[leftIndex] = nextLeft
            this.sizes[rightIndex] = sum - nextLeft
            this._applySizes()
            const detail = { sizes: [...this.sizes] }
            this.$dispatch('ui-resize', detail)
            this.$el?.dispatchEvent(new CustomEvent('resize', { detail, bubbles: false }))
        },

        _resolveHandle(event) {
            if (event.currentTarget instanceof HTMLElement) {
                return event.currentTarget
            }
            return event.target instanceof Element
                ? event.target.closest('[data-slot="resizable-handle"]')
                : null
        },

        startDrag(event) {
            if (event.button > 0) return
            const handle = this._resolveHandle(event)
            if (!handle) return
            const pair = this._handlePair(handle)
            if (!pair || !this._root) return
            const rect = this._root.getBoundingClientRect()
            const containerSize = this.direction === 'vertical' ? rect.height : rect.width
            if (containerSize <= 0) return

            try {
                if (event.pointerId !== undefined) {
                    handle.setPointerCapture?.(event.pointerId)
                }
            } catch {
                // ignore synthetic pointer capture errors
            }
            handle.dataset.dragging = ''
            this.draggingIndex = pair.leftIndex
            this._dragState = {
                handle,
                pair,
                pointerId: event.pointerId ?? null,
                containerSize,
                startCoord: this.direction === 'vertical' ? event.clientY : event.clientX,
                startLeft: this.sizes[pair.leftIndex],
                startRight: this.sizes[pair.rightIndex],
            }
        },

        onDrag(event) {
            if (!this._dragState) return
            if (
                this._dragState.pointerId !== null &&
                event.pointerId !== undefined &&
                event.pointerId !== this._dragState.pointerId
            ) {
                return
            }
            const { pair, containerSize, startCoord, startLeft, startRight } = this._dragState
            const currentCoord = this.direction === 'vertical' ? event.clientY : event.clientX
            const dirSign = this.direction === 'horizontal' && this._isRtl() ? -1 : 1
            const deltaPercent = (((currentCoord - startCoord) * dirSign) / containerSize) * 100
            this.sizes[pair.leftIndex] = startLeft
            this.sizes[pair.rightIndex] = startRight
            this._resizePair(pair.panels, pair.leftIndex, pair.rightIndex, deltaPercent)
        },

        endDrag(event) {
            if (!this._dragState) return
            if (
                this._dragState.pointerId !== null &&
                event?.pointerId !== undefined &&
                event.pointerId !== this._dragState.pointerId
            ) {
                return
            }
            const { handle, pointerId } = this._dragState
            delete handle.dataset.dragging
            try {
                const pid = event?.pointerId ?? pointerId
                if (pid !== null && pid !== undefined && handle.hasPointerCapture?.(pid)) {
                    handle.releasePointerCapture(pid)
                }
            } catch {
                // ignore pointer release race
            }
            this.draggingIndex = -1
            this._dragState = null
        },

        destroy() {
            this.endDrag()
        },

        onHandleKeydown(event) {
            const handle = this._resolveHandle(event)
            if (!handle) return
            const pair = this._handlePair(handle)
            if (!pair) return
            const step = event.shiftKey ? 10 : 2
            const rtl = this.direction === 'horizontal' && this._isRtl()
            const decKey =
                this.direction === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
            const incKey =
                this.direction === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'

            if (event.key === decKey) {
                event.preventDefault()
                this._resizePair(pair.panels, pair.leftIndex, pair.rightIndex, -step)
            } else if (event.key === incKey) {
                event.preventDefault()
                this._resizePair(pair.panels, pair.leftIndex, pair.rightIndex, step)
            } else if (event.key === 'Home') {
                event.preventDefault()
                this._resizePair(pair.panels, pair.leftIndex, pair.rightIndex, -100)
            } else if (event.key === 'End') {
                event.preventDefault()
                this._resizePair(pair.panels, pair.leftIndex, pair.rightIndex, 100)
            }
        },
    }
}
