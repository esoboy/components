import { isDisabled } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'

const HEX6_RE = /^#[0-9a-f]{6}$/i
const HEX3_RE = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i

function toSafeHex(value) {
    const raw = String(value ?? '').trim()
    if (HEX6_RE.test(raw)) return raw
    const short = HEX3_RE.exec(raw)
    if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`
    return '#000000'
}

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
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => String(this.value ?? '').trim() === '',
                focusTarget: () => this.$refs.trigger,
            })
        },

        safeHex() {
            return toSafeHex(this.value)
        },

        pick(color) {
            if (this.disabled || isDisabled(this.$root)) return
            this.value = String(color ?? '')
            this.$dispatch('change', { value: this.value })
        },

        onTextChange() {
            if (this.disabled || isDisabled(this.$root)) return
            this.value = String(this.value ?? '').trim()
            this.$dispatch('change', { value: this.value })
        },

        clear() {
            if (this.disabled || isDisabled(this.$root)) return
            this.value = ''
            this.$dispatch('change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (isPickerTriggerKey(event)) {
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
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !(Number(this.value) > 0),
                focusTarget: () => this.$root,
            })
        },

        activeLevel() {
            return this.hovered || Number(this.value) || 0
        },

        setValue(star) {
            if (this.disabled || this.readonly || isDisabled(this.$root)) return
            const minVal = this.clearable ? 0 : 1
            const next = Math.min(this.max, Math.max(minVal, Number(star) || 0))
            if (Number(this.value) === next) return
            this.value = next
            this.$dispatch('change', { value: this.value })
        },

        select(star) {
            if (this.disabled || this.readonly || isDisabled(this.$root)) return
            this.value = this.clearable && Number(this.value) === star ? 0 : star
            this.$dispatch('change', { value: this.value })
        },

        onKeydown(event) {
            if (this.disabled || this.readonly || isDisabled(this.$root)) return
            const current = Number(this.value) || 0
            if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                event.preventDefault()
                this.setValue(Math.min(this.max, current + 1))
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                event.preventDefault()
                this.setValue(Math.max(this.clearable ? 0 : 1, current - 1))
            } else if (event.key === 'Home') {
                event.preventDefault()
                this.setValue(this.clearable ? 0 : 1)
            } else if (event.key === 'End') {
                event.preventDefault()
                this.setValue(this.max)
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
