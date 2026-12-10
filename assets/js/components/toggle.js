import { createDisabledResolver, visibleItems } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { navigateItems } from '../core/keyboard.js'
import { hasScalarValue, hasValue, toggleListValue } from '../core/value.js'

export function uiToggle({ pressed = false, disabled = false, required = false } = {}) {
    const disabledState = createDisabledResolver(disabled)
    let validator = null

    return {
        pressed: Boolean(pressed),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !this.pressed,
                watchProp: 'pressed',
            })
        },

        toggle() {
            if (disabledState.check(this.$root)) return
            this.pressed = !this.pressed
            this.$dispatch('change', { pressed: this.pressed })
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
    const disabledState = createDisabledResolver(disabled)
    let validator = null

    return {
        value: multiple ? (Array.isArray(value) ? [...value] : []) : value,
        multiple: Boolean(multiple),
        orientation,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => this.selectedValues().length === 0,
            })
        },

        isPressed(candidate) {
            const key = String(candidate)
            if (this.multiple) {
                return hasValue(this.value, key)
            }
            return hasScalarValue(this.value) && String(this.value) === key
        },

        toggle(candidate) {
            if (disabledState.check(this.$root)) return
            if (this.multiple) {
                this.value = toggleListValue(this.value, candidate)
            } else {
                this.value = this.isPressed(candidate) ? null : candidate
            }
            this.$dispatch('change', { value: this.value })
        },

        selectedValues() {
            if (this.multiple) return Array.isArray(this.value) ? this.value : []
            return hasScalarValue(this.value) ? [this.value] : []
        },

        onGroupKeydown(event) {
            if (disabledState.check(this.$root)) return
            const items = visibleItems(this.$root, '[data-slot="toggle-group-item"]').filter(
                (el) => el.closest('[data-slot="toggle-group"]') === this.$root,
            )
            navigateItems(event, items, { orientation: this.orientation, loop: true })
        },

        destroy() {
            validator?.destroy()
        },
    }
}
