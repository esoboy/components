import { clamp, createDisabledResolver, readDomNumber } from '../core/dom.js'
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
    const defaultMin = !hasScalarValue(min) ? -Infinity : Number(min)
    const defaultMax = !hasScalarValue(max) ? Infinity : Number(max)
    const parsedStep = Number(step)
    const defaultStep = Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : 1
    const defaultPrecision = hasScalarValue(precision) ? Math.max(0, Number(precision) || 0) : null
    const disabledState = createDisabledResolver(disabled)
    let validator = null

    const resolveConfig = (root) => {
        const minVal = readDomNumber(root, 'data-min', defaultMin) ?? -Infinity
        const maxVal = readDomNumber(root, 'data-max', defaultMax) ?? Infinity
        const rawStep = readDomNumber(root, 'data-step', defaultStep) ?? defaultStep
        const stepVal = rawStep > 0 ? rawStep : defaultStep
        const rawPrec = readDomNumber(root, 'data-precision', defaultPrecision)
        const explicitPrecision = rawPrec !== null ? Math.max(0, Math.floor(rawPrec)) : null
        return { minVal, maxVal, stepVal, explicitPrecision }
    }

    const formatWith = (num, root, { preserveDecimals = false, basePrecision = 0 } = {}) => {
        if (!hasScalarValue(num) || Number.isNaN(Number(num))) return ''
        const { minVal, maxVal, stepVal, explicitPrecision } = resolveConfig(root)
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
            disabledState.init(this.$root)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !hasScalarValue(this.value),
                focusTarget: () => this.$refs.input,
            })
        },

        canDecrease() {
            if (disabledState.check(this.$root)) return false
            if (!hasScalarValue(this.value)) return true
            return Number(this.value) > resolveConfig(this.$root).minVal
        },

        canIncrease() {
            if (disabledState.check(this.$root)) return false
            if (!hasScalarValue(this.value)) return true
            return Number(this.value) < resolveConfig(this.$root).maxVal
        },

        stepBy(delta) {
            if (disabledState.check(this.$root)) return
            const { minVal, stepVal } = resolveConfig(this.$root)
            const base = !hasScalarValue(this.value)
                ? Number.isFinite(minVal)
                    ? minVal
                    : 0
                : Number(this.value)
            this.value = formatWith(base + delta * stepVal, this.$root, {
                basePrecision: stepPrecision(base),
            })
            if (this.$refs.input) this.$refs.input.value = String(this.value)
            this.$dispatch('change', { value: this.value })
        },

        commit(raw) {
            if (disabledState.check(this.$root)) return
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
                const { explicitPrecision } = resolveConfig(this.$root)
                this.value = formatWith(parsed, this.$root, {
                    preserveDecimals: explicitPrecision === null,
                })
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
