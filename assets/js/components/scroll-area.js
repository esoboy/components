import { getScrollEdges, observeElementResize } from '../core/dom.js'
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
            const { canStart, canEnd } = getScrollEdges(el, 1)
            this.fadeLeft = canStart
            this.fadeRight = canEnd
        },

        destroy() {
            destroyed = true
            cleanupResize()
            cleanupMutation()
        },
    }
}
