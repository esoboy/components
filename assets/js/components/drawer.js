import { capturePointer, isRtl, releasePointer } from '../core/dom.js'
import { uiDialog } from '../core/overlay.js'

export function uiDrawer({ open = false, side = 'bottom', dismissible = true } = {}) {
    const base = uiDialog({ open, modal: true, dismissible })
    let startPos = null
    let currentDelta = 0
    let activePointerId = null
    let captureTarget = null

    const resolveSide = (panel) => panel?.dataset?.side || side
    const isHorizontal = (panel) => {
        const s = resolveSide(panel)
        return s === 'left' || s === 'right'
    }

    const resolveSign = (panel) => {
        const s = resolveSide(panel)
        if (s !== 'left' && s !== 'right') {
            return s === 'top' ? -1 : 1
        }
        const baseSign = s === 'left' ? -1 : 1
        return isRtl(panel) ? -baseSign : baseSign
    }

    const releaseDragState = () => {
        if (captureTarget && activePointerId !== null) {
            releasePointer(captureTarget, activePointerId)
        }
        captureTarget = null
        activePointerId = null
        startPos = null
        currentDelta = 0
    }

    const resetDrag = (panel) => {
        releaseDragState()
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

        onNativeClose() {
            this.dragging = false
            resetDrag(this.$refs.panel)
            base.onNativeClose.call(this)
        },

        onPointerDown(event) {
            if (!this.dismissible || event.button > 0) return
            const panel = this.$refs.panel
            this.dragging = true
            startPos = isHorizontal(panel) ? event.clientX : event.clientY
            currentDelta = 0
            activePointerId = event.pointerId ?? null
            captureTarget = event.currentTarget
            if (activePointerId !== null) {
                capturePointer(captureTarget, activePointerId)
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
            const horizontal = isHorizontal(panel)
            const sign = resolveSign(panel)
            const pos = horizontal ? event.clientX : event.clientY
            const delta = (pos - startPos) * sign
            currentDelta = Math.max(0, delta)
            if (panel) {
                const axis = horizontal ? 'X' : 'Y'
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
            const threshold = panel
                ? (isHorizontal(panel) ? panel.offsetWidth : panel.offsetHeight) * 0.25
                : 80
            this.dragging = false
            if (delta >= Math.max(60, threshold)) {
                releaseDragState()
                if (panel) {
                    // Apply data-closed before clearing inline transform so CSS transitions
                    // smoothly from the dragged offset directly to the off-screen exit state.
                    panel.removeAttribute('data-open')
                    panel.setAttribute('data-closed', '')
                    panel.style.transform = ''
                }
                base.hide.call(this)
            } else {
                resetDrag(panel)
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
