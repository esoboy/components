import { uiDialog } from '../core/overlay.js'

export function uiDrawer({ open = false, side = 'bottom', dismissible = true } = {}) {
    const base = uiDialog({ open, modal: true, dismissible })
    let startPos = null
    let currentDelta = 0

    const isHorizontal = () => side === 'left' || side === 'right'

    return {
        ...base,
        dragging: false,

        onPointerDown(event) {
            if (!this.dismissible || event.button > 0) return
            this.dragging = true
            startPos = isHorizontal() ? event.clientX : event.clientY
            currentDelta = 0
            event.currentTarget.setPointerCapture?.(event.pointerId)
        },

        onPointerMove(event) {
            if (!this.dragging || startPos === null) return
            const pos = isHorizontal() ? event.clientX : event.clientY
            let delta = pos - startPos
            if (side === 'top' || side === 'left') delta = -delta
            currentDelta = Math.max(0, delta)
            const panel = this.$refs.panel
            if (panel) {
                const axis = isHorizontal() ? 'X' : 'Y'
                const sign = side === 'top' || side === 'left' ? -1 : 1
                panel.style.transform = `translate${axis}(${sign * currentDelta}px)`
            }
        },

        onPointerUp() {
            if (!this.dragging) return
            this.dragging = false
            const panel = this.$refs.panel
            if (panel) panel.style.transform = ''
            const threshold = panel
                ? (isHorizontal() ? panel.offsetWidth : panel.offsetHeight) * 0.25
                : 80
            if (currentDelta >= Math.max(60, threshold)) {
                this.hide()
            }
            startPos = null
            currentDelta = 0
        },
    }
}
