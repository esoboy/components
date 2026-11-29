import { clamp, isDisabled } from '../core/dom.js'

export function uiNumberInput({
    value = null,
    min = null,
    max = null,
    step = 1,
    precision = null,
    disabled = false,
} = {}) {
    const initial = value === null || value === '' ? '' : Number(value)
    const minVal = min === null || min === '' ? -Infinity : Number(min)
    const maxVal = max === null || max === '' ? Infinity : Number(max)
    const stepVal = Number(step) || 1

    const format = (num) => {
        if (num === '' || num === null || Number.isNaN(Number(num))) return ''
        const clamped = clamp(Number(num), minVal, maxVal)
        if (precision !== null && precision !== '') {
            return Number(clamped.toFixed(Number(precision)))
        }
        const decimals = (String(stepVal).split('.')[1] ?? '').length
        return Number(clamped.toFixed(decimals))
    }

    return {
        value: initial,
        disabled: Boolean(disabled),

        canDecrease() {
            if (this.disabled) return false
            if (this.value === '' || this.value === null) return true
            return Number(this.value) > minVal
        },

        canIncrease() {
            if (this.disabled) return false
            if (this.value === '' || this.value === null) return true
            return Number(this.value) < maxVal
        },

        stepBy(delta) {
            if (this.disabled || isDisabled(this.$root)) return
            const base =
                this.value === '' || this.value === null
                    ? Number.isFinite(minVal)
                        ? minVal
                        : 0
                    : Number(this.value)
            this.value = format(base + delta * stepVal)
            this.$dispatch('ui-change', { value: this.value })
        },

        commit(raw) {
            if (raw === '' || raw === null) {
                this.value = ''
                return
            }
            const parsed = Number(raw)
            if (!Number.isNaN(parsed)) {
                this.value = format(parsed)
                this.$dispatch('ui-change', { value: this.value })
            }
        },
    }
}
