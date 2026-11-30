import { clamp, isDisabled } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { hasScalarValue, roundToPrecision, stepPrecision } from '../core/value.js'

export function uiSlider({
    value = 0,
    min = 0,
    max = 100,
    step = 1,
    range = false,
    disabled = false,
    required = false,
} = {}) {
    const minVal = Number.isFinite(Number(min)) ? Number(min) : 0
    const rawMax = Number.isFinite(Number(max)) ? Number(max) : 100
    const maxVal = rawMax >= minVal ? rawMax : minVal
    const parsedStep = Number(step)
    const stepVal = Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : 1
    const decimals = stepPrecision(stepVal)

    const snap = (raw) => {
        const numeric = hasScalarValue(raw) && Number.isFinite(Number(raw)) ? Number(raw) : minVal
        const stepped = Math.round((numeric - minVal) / stepVal) * stepVal + minVal
        return roundToPrecision(clamp(stepped, minVal, maxVal), decimals)
    }

    const normalize = (val) => {
        if (range) {
            const arr = Array.isArray(val) ? val : [minVal, maxVal]
            const a = snap(arr[0] ?? minVal)
            const b = snap(arr[1] ?? maxVal)
            return a <= b ? [a, b] : [b, a]
        }
        return snap(Array.isArray(val) ? (val[0] ?? minVal) : (val ?? minVal))
    }

    let activeThumb = null
    let activePointerId = null
    let validator = null

    return {
        value: normalize(value),
        min: minVal,
        max: maxVal,
        step: stepVal,
        range: Boolean(range),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () =>
                    this.range
                        ? !Array.isArray(this.value) || this.value.length < 2
                        : !hasScalarValue(this.value),
            })
        },

        _isRtl() {
            const el = this.$refs.track ?? this.$root
            return Boolean(
                el &&
                typeof getComputedStyle === 'function' &&
                getComputedStyle(el).direction === 'rtl',
            )
        },

        values() {
            if (this.range) {
                return Array.isArray(this.value) && this.value.length >= 2
                    ? [snap(this.value[0]), snap(this.value[1])]
                    : [this.min, this.max]
            }
            return [snap(this.value)]
        },

        percent(val) {
            if (this.max === this.min) return 0
            return clamp(((Number(val) - this.min) / (this.max - this.min)) * 100, 0, 100)
        },

        rangeStyle() {
            const vals = this.values()
            if (this.range) {
                const start = this.percent(vals[0])
                const end = this.percent(vals[1])
                return `inset-inline-start: ${start}%; width: ${Math.max(0, end - start)}%;`
            }
            return `inset-inline-start: 0%; width: ${this.percent(vals[0])}%;`
        },

        setThumb(index, raw) {
            if (this.disabled || isDisabled(this.$root)) return
            const next = snap(raw)
            if (this.range) {
                const pair = [...this.values()]
                pair[index] = index === 0 ? Math.min(next, pair[1]) : Math.max(next, pair[0])
                this.value = pair
            } else {
                this.value = next
            }
            this.$dispatch('change', { value: this.value })
        },

        valueFromPointer(event) {
            const track = this.$refs.track
            if (!track) return this.min
            const rect = track.getBoundingClientRect()
            const rawRatio = clamp((event.clientX - rect.left) / (rect.width || 1), 0, 1)
            const ratio = this._isRtl() ? 1 - rawRatio : rawRatio
            return this.min + ratio * (this.max - this.min)
        },

        onTrackPointerDown(event) {
            if (this.disabled || isDisabled(this.$root) || event.button > 0) return
            const target = this.valueFromPointer(event)
            if (this.range) {
                const [a, b] = this.values()
                if (a === b) {
                    activeThumb = target > b ? 1 : 0
                } else {
                    activeThumb = Math.abs(target - a) <= Math.abs(target - b) ? 0 : 1
                }
            } else {
                activeThumb = 0
            }
            activePointerId = event.pointerId ?? null
            this.setThumb(activeThumb, target)
            try {
                if (activePointerId !== null) {
                    this.$refs.track?.setPointerCapture?.(activePointerId)
                }
            } catch {
                // ignore synthetic pointer capture errors
            }
        },

        onTrackPointerMove(event) {
            if (activeThumb === null) return
            if (
                activePointerId !== null &&
                event.pointerId !== undefined &&
                event.pointerId !== activePointerId
            ) {
                return
            }
            this.setThumb(activeThumb, this.valueFromPointer(event))
        },

        onTrackPointerUp(event) {
            const pointerId = event?.pointerId ?? activePointerId
            if (pointerId !== null && pointerId !== undefined) {
                try {
                    if (this.$refs.track?.hasPointerCapture?.(pointerId)) {
                        this.$refs.track.releasePointerCapture(pointerId)
                    }
                } catch {
                    // ignore pointer capture race
                }
            }
            activeThumb = null
            activePointerId = null
        },

        onThumbKeydown(index, event) {
            if (this.disabled || isDisabled(this.$root)) return
            const current = this.values()[index]
            const big = this.step * 10
            const rtl = this._isRtl()
            let next = null

            if (event.key === 'ArrowUp' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
                next = current + this.step
            } else if (
                event.key === 'ArrowDown' ||
                event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')
            ) {
                next = current - this.step
            } else if (event.key === 'PageUp') next = current + big
            else if (event.key === 'PageDown') next = current - big
            else if (event.key === 'Home') next = this.min
            else if (event.key === 'End') next = this.max

            if (next !== null) {
                event.preventDefault()
                this.setThumb(index, next)
            }
        },

        destroy() {
            validator?.destroy()
        },
    }
}
