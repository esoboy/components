import { isDisabled } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'
import { uiPopover } from '../core/overlay.js'

export function uiColorPicker({ value = '#000000', disabled = false, required = false } = {}) {
    const initial = typeof value === 'string' ? value : ''
    const popover = uiPopover()
    let validator = null

    return {
        ...popover,
        value: initial,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            popover.init.call(this)
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => String(this.value ?? '').trim() === '',
                focusTarget: () => this.$refs.trigger,
            })
            this.$watch('value', () => {
                if (String(this.value ?? '').trim() !== '') validator?.clear()
            })
        },

        pick(color) {
            if (this.disabled || isDisabled(this.$root)) return
            this.value = color
            this.$dispatch('ui-change', { value: this.value })
        },

        clear() {
            if (this.disabled || isDisabled(this.$root)) return
            this.value = ''
            this.$dispatch('ui-change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (event.target !== event.currentTarget) return
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
                event.preventDefault()
                if (!this.disabled && !isDisabled(this.$root)) this.toggle()
            }
        },

        destroy() {
            validator?.destroy()
            popover.destroy.call(this)
        },
    }
}

export function uiRating({
    value = 0,
    max = 5,
    clearable = false,
    readonly = false,
    disabled = false,
    required = false,
} = {}) {
    const initial = Number(value) || 0
    const maxVal = Math.max(1, Number(max) || 5)
    let validator = null

    return {
        value: initial,
        hovered: 0,
        max: maxVal,
        clearable: Boolean(clearable),
        readonly: Boolean(readonly),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => !(Number(this.value) > 0),
                focusTarget: () => this.$root,
            })
            this.$watch('value', () => {
                if (Number(this.value) > 0) validator?.clear()
            })
        },

        activeLevel() {
            return this.hovered || Number(this.value) || 0
        },

        select(star) {
            if (this.disabled || this.readonly || isDisabled(this.$root)) return
            this.value = this.clearable && Number(this.value) === star ? 0 : star
            this.$dispatch('ui-change', { value: this.value })
        },

        onKeydown(event) {
            if (this.disabled || this.readonly || isDisabled(this.$root)) return
            const current = Number(this.value) || 0
            if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                event.preventDefault()
                this.select(Math.min(this.max, current + 1))
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                event.preventDefault()
                this.select(Math.max(this.clearable ? 0 : 1, current - 1))
            } else if (event.key === 'Home') {
                event.preventDefault()
                this.select(this.clearable ? 0 : 1)
            } else if (event.key === 'End') {
                event.preventDefault()
                this.select(this.max)
            }
        },

        destroy() {
            validator?.destroy()
        },
    }
}

export function uiPassword() {
    return {
        revealed: false,

        toggle() {
            this.revealed = !this.revealed
        },
    }
}
