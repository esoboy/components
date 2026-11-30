import { uiDialog } from '../core/overlay.js'

export function uiDrawer({ open = false, side = 'bottom', dismissible = true } = {}) {
    const base = uiDialog({ open, modal: true, dismissible })
    let startPos = null
    let currentDelta = 0
    let activePointerId = null
    let captureTarget = null

    const isHorizontal = () => side === 'left' || side === 'right'

    const resolveSign = (panel) => {
        if (!isHorizontal()) {
            return side === 'top' ? -1 : 1
        }
        const rtl =
            panel &&
            typeof getComputedStyle === 'function' &&
            getComputedStyle(panel).direction === 'rtl'
        const baseSign = side === 'left' ? -1 : 1
        return rtl ? -baseSign : baseSign
    }

    const resetDrag = (panel) => {
        if (captureTarget && activePointerId !== null) {
            try {
                if (captureTarget.hasPointerCapture?.(activePointerId)) {
                    captureTarget.releasePointerCapture(activePointerId)
                }
            } catch {
                // ignore pointer capture release race
            }
        }
        captureTarget = null
        activePointerId = null
        startPos = null
        currentDelta = 0
        if (panel) panel.style.transform = ''
    }

    return {
        ...base,
        dragging: false,

        hide() {
            this.dragging = false
            resetDrag(this.$refs.panel)
            base.hide.call(this)
        },

        onCancel(event) {
            this.dragging = false
            resetDrag(this.$refs.panel)
            base.onCancel.call(this, event)
        },

        onPointerDown(event) {
            if (!this.dismissible || event.button > 0) return
            this.dragging = true
            startPos = isHorizontal() ? event.clientX : event.clientY
            currentDelta = 0
            activePointerId = event.pointerId ?? null
            captureTarget = event.currentTarget
            try {
                if (activePointerId !== null) {
                    captureTarget?.setPointerCapture?.(activePointerId)
                }
            } catch {
                // ignore synthetic pointer capture errors
            }
        },

        onPointerMove(event) {
            if (!this.dragging || startPos === null) return
            if (
                activePointerId !== null &&
                event.pointerId !== undefined &&
                event.pointerId !== activePointerId
            ) {
                return
            }
            const panel = this.$refs.panel
            const sign = resolveSign(panel)
            const pos = isHorizontal() ? event.clientX : event.clientY
            const delta = (pos - startPos) * sign
            currentDelta = Math.max(0, delta)
            if (panel) {
                const axis = isHorizontal() ? 'X' : 'Y'
                panel.style.transform = `translate${axis}(${sign * currentDelta}px)`
            }
        },

        onPointerUp(event) {
            if (!this.dragging) return
            if (
                activePointerId !== null &&
                event?.pointerId !== undefined &&
                event.pointerId !== activePointerId
            ) {
                return
            }
            const panel = this.$refs.panel
            const delta = currentDelta
            this.dragging = false
            resetDrag(panel)
            const threshold = panel
                ? (isHorizontal() ? panel.offsetWidth : panel.offsetHeight) * 0.25
                : 80
            if (delta >= Math.max(60, threshold)) {
                this.hide()
            }
        },

        onPointerCancel(event) {
            if (!this.dragging) return
            if (
                activePointerId !== null &&
                event?.pointerId !== undefined &&
                event.pointerId !== activePointerId
            ) {
                return
            }
            this.dragging = false
            resetDrag(this.$refs.panel)
        },

        destroy() {
            this.dragging = false
            resetDrag(this.$refs.panel)
            base.destroy.call(this)
        },
    }
}
