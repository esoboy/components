import { clamp, isDisabled } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { hasScalarValue, roundToPrecision, stepPrecision } from '../core/value.js'

export function uiNumberInput({
    value = null,
    min = null,
    max = null,
    step = 1,
    precision = null,
    disabled = false,
    required = false,
} = {}) {
    const initial = !hasScalarValue(value) ? '' : Number(value)
    const minVal = !hasScalarValue(min) ? -Infinity : Number(min)
    const maxVal = !hasScalarValue(max) ? Infinity : Number(max)
    const parsedStep = Number(step)
    const stepVal = Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : 1
    const hasExplicitPrecision = hasScalarValue(precision)
    const explicitPrecision = hasExplicitPrecision ? Math.max(0, Number(precision) || 0) : null
    let validator = null

    const format = (num, { preserveDecimals = false, basePrecision = 0 } = {}) => {
        if (!hasScalarValue(num) || Number.isNaN(Number(num))) return ''
        const clamped = clamp(Number(num), minVal, maxVal)
        if (explicitPrecision !== null) {
            return roundToPrecision(clamped, explicitPrecision)
        }
        if (preserveDecimals) {
            return clamped
        }
        const decimals = Math.max(stepPrecision(stepVal), basePrecision)
        return roundToPrecision(clamped, decimals)
    }

    return {
        value: Number.isNaN(initial) ? '' : initial,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !hasScalarValue(this.value),
                focusTarget: () => this.$refs.input,
            })
        },

        canDecrease() {
            if (this.disabled || isDisabled(this.$root)) return false
            if (!hasScalarValue(this.value)) return true
            return Number(this.value) > minVal
        },

        canIncrease() {
            if (this.disabled || isDisabled(this.$root)) return false
            if (!hasScalarValue(this.value)) return true
            return Number(this.value) < maxVal
        },

        stepBy(delta) {
            if (this.disabled || isDisabled(this.$root)) return
            const base = !hasScalarValue(this.value)
                ? Number.isFinite(minVal)
                    ? minVal
                    : 0
                : Number(this.value)
            this.value = format(base + delta * stepVal, {
                basePrecision: stepPrecision(base),
            })
            if (this.$refs.input) this.$refs.input.value = String(this.value)
            this.$dispatch('change', { value: this.value })
        },

        commit(raw) {
            if (this.disabled || isDisabled(this.$root)) return
            const text = String(raw ?? '').trim()
            if (text === '') {
                const prev = this.value
                this.value = ''
                if (this.$refs.input) this.$refs.input.value = ''
                if (prev !== '') {
                    this.$dispatch('change', { value: this.value })
                }
                return
            }
            const parsed = Number(text)
            if (Number.isFinite(parsed)) {
                this.value = format(parsed, { preserveDecimals: !hasExplicitPrecision })
                if (this.$refs.input) this.$refs.input.value = String(this.value)
                this.$dispatch('change', { value: this.value })
            } else if (this.$refs.input) {
                this.$refs.input.value = hasScalarValue(this.value) ? String(this.value) : ''
            }
        },

        destroy() {
            validator?.destroy()
        },
    }
}
