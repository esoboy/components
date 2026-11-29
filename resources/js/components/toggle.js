import { isDisabled, visibleItems } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'
import { navigateItems } from '../core/keyboard.js'

export function uiToggle({ pressed = false, disabled = false, required = false } = {}) {
    let validator = null

    return {
        pressed: Boolean(pressed),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => !this.pressed,
            })
            this.$watch('pressed', () => {
                if (this.pressed) validator?.clear()
            })
        },

        toggle() {
            if (this.disabled || isDisabled(this.$root)) return
            this.pressed = !this.pressed
            this.$dispatch('ui-change', { pressed: this.pressed })
        },

        destroy() {
            validator?.destroy()
        },
    }
}

export function uiToggleGroup({
    value = null,
    multiple = false,
    orientation = 'horizontal',
    disabled = false,
    required = false,
} = {}) {
    let validator = null

    return {
        value: multiple ? (Array.isArray(value) ? [...value] : []) : value,
        multiple: Boolean(multiple),
        orientation,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => this.selectedValues().length === 0,
            })
            this.$watch('value', () => {
                if (this.selectedValues().length > 0) validator?.clear()
            })
        },

        isPressed(candidate) {
            const key = String(candidate)
            if (this.multiple) {
                return Array.isArray(this.value) && this.value.map(String).includes(key)
            }
            return this.value !== null && this.value !== undefined && String(this.value) === key
        },

        toggle(candidate) {
            if (this.disabled || isDisabled(this.$root)) return
            const key = String(candidate)
            if (this.multiple) {
                const list = Array.isArray(this.value) ? [...this.value] : []
                const index = list.findIndex((item) => String(item) === key)
                if (index >= 0) list.splice(index, 1)
                else list.push(candidate)
                this.value = list
            } else {
                this.value = this.isPressed(candidate) ? null : candidate
            }
            this.$dispatch('ui-change', { value: this.value })
        },

        selectedValues() {
            if (this.multiple) return Array.isArray(this.value) ? this.value : []
            return this.value !== null && this.value !== undefined && this.value !== ''
                ? [this.value]
                : []
        },

        onGroupKeydown(event) {
            const items = visibleItems(this.$root, '[data-slot="toggle-group-item"]')
            navigateItems(event, items, { orientation: this.orientation, loop: true })
        },

        destroy() {
            validator?.destroy()
        },
    }
}
