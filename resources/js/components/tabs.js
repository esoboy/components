import { visibleItems } from '../core/dom.js'
import { navigateItems } from '../core/keyboard.js'

export function uiTabs({ value = null, orientation = 'horizontal' } = {}) {
    return {
        value,
        orientation,

        init() {
            this.$nextTick(() => {
                if (this.value === null || this.value === undefined || this.value === '') {
                    const first = visibleItems(this.$root, '[data-slot="tabs-trigger"]')[0]
                    if (first?.dataset.value !== undefined) {
                        this.value = first.dataset.value
                    }
                }
            })
        },

        isActive(candidate) {
            return (
                this.value !== null &&
                this.value !== undefined &&
                String(this.value) === String(candidate)
            )
        },

        select(candidate) {
            this.value = candidate
            this.$dispatch('ui-change', { value: this.value })
        },

        onListKeydown(event) {
            const triggers = visibleItems(this.$root, '[data-slot="tabs-trigger"]')
            const target = navigateItems(event, triggers, {
                orientation: this.orientation,
                loop: true,
            })
            if (target?.dataset.value !== undefined) {
                this.select(target.dataset.value)
            }
        },
    }
}
