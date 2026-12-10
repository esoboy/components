import { createDisabledResolver } from '../core/dom.js'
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
    const disabledState = createDisabledResolver(disabled)
    let validator = null

    return {
        ...popover,
        value: initial,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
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
            if (disabledState.check(this.$root)) return
            this.value = String(color ?? '')
            this.$dispatch('change', { value: this.value })
        },

        onTextChange() {
            if (disabledState.check(this.$root)) return
            this.value = String(this.value ?? '').trim()
            this.$dispatch('change', { value: this.value })
        },

        clear() {
            if (disabledState.check(this.$root)) return
            this.value = ''
            this.$dispatch('change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (isPickerTriggerKey(event)) {
                event.preventDefault()
                if (!disabledState.check(this.$root)) this.toggle()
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
    const disabledState = createDisabledResolver(disabled)
    let hadInitialReadonly = false
    let validator = null

    const isLocked = (root, fallbackReadonly) => {
        if (disabledState.check(root)) return true
        if (root?.hasAttribute?.('data-readonly')) return true
        return Boolean(fallbackReadonly) && !hadInitialReadonly
    }

    return {
        value: initial,
        hovered: 0,
        max: maxVal,
        clearable: Boolean(clearable),
        readonly: Boolean(readonly),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
            hadInitialReadonly = Boolean(this.$root?.hasAttribute?.('data-readonly'))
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
            if (isLocked(this.$root, this.readonly)) return
            const minVal = this.clearable ? 0 : 1
            const next = Math.min(this.max, Math.max(minVal, Number(star) || 0))
            if (Number(this.value) === next) return
            this.value = next
            this.$dispatch('change', { value: this.value })
        },

        select(star) {
            if (isLocked(this.$root, this.readonly)) return
            this.value = this.clearable && Number(this.value) === star ? 0 : star
            this.$dispatch('change', { value: this.value })
        },

        onKeydown(event) {
            if (isLocked(this.$root, this.readonly)) return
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

/**
 * Livewire 4 `wire:model*` + `x-modelable` coordinator for `<x-ui::radio-group>`.
 */
export function uiRadioGroup({ value = null, disabled = false } = {}) {
    const disabledState = createDisabledResolver(disabled)
    let validator = null
    let destroyed = false
    let onRadioChange = null

    const syncRadios = (root, val) => {
        if (!root) return
        const str = val === null || val === undefined ? null : String(val)
        for (const input of root.querySelectorAll(
            'input[type="radio"][data-slot="radio-group-item"]',
        )) {
            const shouldCheck = str !== null && input.value === str
            if (input.checked !== shouldCheck) {
                input.checked = shouldCheck
            }
        }
    }

    return {
        value,

        init() {
            const root = this.$root
            disabledState.init(root)
            validator = attachStepValidation(this, {
                required: Boolean(root?.hasAttribute?.('data-required')),
                isEmpty: () => this.value === null || this.value === undefined || this.value === '',
            })
            onRadioChange = (event) => {
                const target = event.target
                if (
                    destroyed ||
                    !target ||
                    !target.matches?.('input[type="radio"][data-slot="radio-group-item"]')
                ) {
                    return
                }
                if (disabledState.check(root)) {
                    syncRadios(root, this.value)
                    return
                }
                event.stopPropagation()
                if (target.checked) {
                    this.value = target.value
                    this.$dispatch('change', { value: this.value })
                }
            }
            root?.addEventListener('change', onRadioChange)
            this.$nextTick(() => {
                if (destroyed) return
                syncRadios(root, this.value)
                this.$watch('value', (next) => {
                    if (!destroyed) syncRadios(root, next)
                })
            })
        },

        destroy() {
            destroyed = true
            if (onRadioChange) {
                this.$root?.removeEventListener('change', onRadioChange)
                onRadioChange = null
            }
            validator?.destroy()
        },
    }
}
