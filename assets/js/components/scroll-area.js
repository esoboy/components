import { observeElementResize } from '../core/canvas.js'
import { observeListMutations } from '../core/search.js'

export function uiScrollArea() {
    let destroyed = false
    let cleanupResize = () => {}
    let cleanupMutation = () => {}

    return {
        fadeTop: false,
        fadeBottom: false,
        fadeLeft: false,
        fadeRight: false,

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                const viewport = this.$refs.viewport
                this.update()
                if (viewport) {
                    cleanupResize = observeElementResize(viewport, () => {
                        if (!destroyed) this.update()
                    })
                    cleanupMutation = observeListMutations(viewport, () => {
                        if (!destroyed) this.update()
                    })
                }
            })
        },

        update() {
            const el = this.$refs.viewport
            if (!el) return
            this.fadeTop = el.scrollTop > 1
            this.fadeBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1
            const maxX = Math.max(0, el.scrollWidth - el.clientWidth)
            const scrolledX = Math.abs(el.scrollLeft)
            this.fadeLeft = scrolledX > 1
            this.fadeRight = scrolledX < maxX - 1
        },

        destroy() {
            destroyed = true
            cleanupResize()
            cleanupMutation()
        },
    }
}
