import {
    capturePointer,
    clamp,
    createDisabledResolver,
    isRtl,
    readDomNumber,
    releasePointer,
} from '../core/dom.js'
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
    const defaultMin = Number.isFinite(Number(min)) ? Number(min) : 0
    const rawDefaultMax = Number.isFinite(Number(max)) ? Number(max) : 100
    const defaultMax = rawDefaultMax >= defaultMin ? rawDefaultMax : defaultMin
    const parsedStep = Number(step)
    const defaultStep = Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : 1
    const disabledState = createDisabledResolver(disabled)

    const resolveBounds = (root) => {
        const minVal = readDomNumber(root, 'data-min', defaultMin) ?? defaultMin
        const rawMax = readDomNumber(root, 'data-max', defaultMax) ?? defaultMax
        const maxVal = rawMax >= minVal ? rawMax : minVal
        const rawStep = readDomNumber(root, 'data-step', defaultStep) ?? defaultStep
        const stepVal = rawStep > 0 ? rawStep : defaultStep
        return { minVal, maxVal, stepVal, decimals: stepPrecision(stepVal) }
    }

    const snapWith = (raw, { minVal, maxVal, stepVal, decimals }) => {
        const numeric = hasScalarValue(raw) && Number.isFinite(Number(raw)) ? Number(raw) : minVal
        const stepped = Math.round((numeric - minVal) / stepVal) * stepVal + minVal
        return roundToPrecision(clamp(stepped, minVal, maxVal), decimals)
    }

    const initialBounds = {
        minVal: defaultMin,
        maxVal: defaultMax,
        stepVal: defaultStep,
        decimals: stepPrecision(defaultStep),
    }

    const normalize = (val) => {
        if (range) {
            const arr = Array.isArray(val) ? val : [defaultMin, defaultMax]
            const a = snapWith(arr[0] ?? defaultMin, initialBounds)
            const b = snapWith(arr[1] ?? defaultMax, initialBounds)
            return a <= b ? [a, b] : [b, a]
        }
        return snapWith(
            Array.isArray(val) ? (val[0] ?? defaultMin) : (val ?? defaultMin),
            initialBounds,
        )
    }

    let activeThumb = null
    let activePointerId = null
    let dragTrackRect = null
    let dragRtl = null
    let dragDirty = false
    let validator = null

    return {
        value: normalize(value),
        min: defaultMin,
        max: defaultMax,
        step: defaultStep,
        range: Boolean(range),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () =>
                    this.range
                        ? !Array.isArray(this.value) || this.value.length < 2
                        : !hasScalarValue(this.value),
            })
        },

        _bounds() {
            return resolveBounds(this.$root)
        },

        _isRtl() {
            return isRtl(this.$refs.track ?? this.$root)
        },

        values() {
            const b = this._bounds()
            if (this.range) {
                return Array.isArray(this.value) && this.value.length >= 2
                    ? [snapWith(this.value[0], b), snapWith(this.value[1], b)]
                    : [b.minVal, b.maxVal]
            }
            return [snapWith(this.value, b)]
        },

        percent(val) {
            const { minVal, maxVal } = this._bounds()
            if (maxVal === minVal) return 0
            return clamp(((Number(val) - minVal) / (maxVal - minVal)) * 100, 0, 100)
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

        setThumb(index, raw, { commit = true } = {}) {
            if (disabledState.check(this.$root)) return false
            const b = this._bounds()
            const next = snapWith(raw, b)
            if (this.range) {
                const current = this.values()
                const pair = [...current]
                pair[index] = index === 0 ? Math.min(next, pair[1]) : Math.max(next, pair[0])
                if (pair[0] === current[0] && pair[1] === current[1]) return false
                this.value = pair
            } else {
                const current = this.values()[0]
                if (next === current && this.value === next) return false
                this.value = next
            }
            if (commit) {
                this.$dispatch('change', { value: this.value })
            } else {
                this.$dispatch('input', { value: this.value })
            }
            return true
        },

        valueFromPointer(event) {
            const { minVal, maxVal } = this._bounds()
            const track = this.$refs.track
            if (!track) return minVal
            const rect = dragTrackRect ?? track.getBoundingClientRect()
            const rawRatio = clamp((event.clientX - rect.left) / (rect.width || 1), 0, 1)
            const rtl = dragRtl ?? this._isRtl()
            const ratio = rtl ? 1 - rawRatio : rawRatio
            return minVal + ratio * (maxVal - minVal)
        },

        onTrackPointerDown(event) {
            if (disabledState.check(this.$root) || event.button > 0) return
            const track = this.$refs.track
            dragTrackRect = track ? track.getBoundingClientRect() : null
            dragRtl = this._isRtl()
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
            dragDirty = this.setThumb(activeThumb, target, { commit: false })
            if (activePointerId !== null) {
                capturePointer(this.$refs.track, activePointerId)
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
            if (this.setThumb(activeThumb, this.valueFromPointer(event), { commit: false })) {
                dragDirty = true
            }
        },

        onTrackPointerUp(event) {
            const pointerId = event?.pointerId ?? activePointerId
            if (pointerId !== null && pointerId !== undefined) {
                releasePointer(this.$refs.track, pointerId)
            }
            if (dragDirty) {
                dragDirty = false
                this.$dispatch('change', { value: this.value })
            }
            activeThumb = null
            activePointerId = null
            dragTrackRect = null
            dragRtl = null
        },

        onThumbKeydown(index, event) {
            if (disabledState.check(this.$root)) return
            const { minVal, maxVal, stepVal } = this._bounds()
            const current = this.values()[index]
            const big = stepVal * 10
            const rtl = this._isRtl()
            let next = null

            if (event.key === 'ArrowUp' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
                next = current + stepVal
            } else if (
                event.key === 'ArrowDown' ||
                event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')
            ) {
                next = current - stepVal
            } else if (event.key === 'PageUp') next = current + big
            else if (event.key === 'PageDown') next = current - big
            else if (event.key === 'Home') next = minVal
            else if (event.key === 'End') next = maxVal

            if (next !== null) {
                event.preventDefault()
                this.setThumb(index, next, { commit: true })
            }
        },

        destroy() {
            dragTrackRect = null
            dragRtl = null
            dragDirty = false
            validator?.destroy()
        },
    }
}
