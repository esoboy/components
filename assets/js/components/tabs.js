import { isDisabled, visibleItems } from '../core/dom.js'
import { navigateItems } from '../core/keyboard.js'
import { hasScalarValue } from '../core/value.js'

export function uiTabs({ value = null, orientation = 'horizontal' } = {}) {
    let destroyed = false

    return {
        value,
        orientation,

        _triggers() {
            return visibleItems(this.$root, '[data-slot="tabs-trigger"]').filter(
                (el) => el.closest('[data-slot="tabs"]') === this.$root,
            )
        },

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                if (!hasScalarValue(this.value)) {
                    const first = this._triggers()[0]
                    if (first?.dataset.value !== undefined) {
                        this.value = first.dataset.value
                    }
                }
            })
        },

        isActive(candidate) {
            return hasScalarValue(this.value) && String(this.value) === String(candidate)
        },

        select(candidate) {
            if (isDisabled(this.$root)) return
            this.value = candidate
            this.$dispatch('change', { value: this.value })
        },

        onListKeydown(event) {
            if (isDisabled(this.$root)) return
            const triggers = this._triggers()
            const target = navigateItems(event, triggers, {
                orientation: this.orientation,
                loop: true,
            })
            if (target?.dataset.value !== undefined) {
                this.select(target.dataset.value)
            }
        },

        destroy() {
            destroyed = true
        },
    }
}
