import { clamp, isDisabled } from '../core/dom.js'

export function uiSlider({
    value = 0,
    min = 0,
    max = 100,
    step = 1,
    range = false,
    disabled = false,
} = {}) {
    const minVal = Number(min)
    const maxVal = Number(max)
    const stepVal = Math.max(Number(step) || 1, 0.0001)

    const snap = (raw) => {
        const stepped = Math.round((raw - minVal) / stepVal) * stepVal + minVal
        const decimals = (String(stepVal).split('.')[1] ?? '').length
        return Number(clamp(stepped, minVal, maxVal).toFixed(decimals))
    }

    const normalize = (val) => {
        if (range) {
            const arr = Array.isArray(val) ? val : [minVal, maxVal]
            const a = snap(Number(arr[0] ?? minVal))
            const b = snap(Number(arr[1] ?? maxVal))
            return a <= b ? [a, b] : [b, a]
        }
        return snap(Number(Array.isArray(val) ? (val[0] ?? minVal) : (val ?? minVal)))
    }

    let activeThumb = null

    return {
        value: normalize(value),
        min: minVal,
        max: maxVal,
        step: stepVal,
        range: Boolean(range),
        disabled: Boolean(disabled),

        values() {
            return this.range
                ? Array.isArray(this.value)
                    ? this.value
                    : [this.min, this.max]
                : [Number(this.value)]
        },

        percent(val) {
            if (this.max === this.min) return 0
            return ((Number(val) - this.min) / (this.max - this.min)) * 100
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
            this.$dispatch('ui-change', { value: this.value })
        },

        valueFromPointer(event) {
            const track = this.$refs.track
            if (!track) return this.min
            const rect = track.getBoundingClientRect()
            const ratio = clamp((event.clientX - rect.left) / (rect.width || 1), 0, 1)
            return this.min + ratio * (this.max - this.min)
        },

        onTrackPointerDown(event) {
            if (this.disabled || isDisabled(this.$root) || event.button > 0) return
            const target = this.valueFromPointer(event)
            if (this.range) {
                const [a, b] = this.values()
                activeThumb = Math.abs(target - a) <= Math.abs(target - b) ? 0 : 1
            } else {
                activeThumb = 0
            }
            this.setThumb(activeThumb, target)
            this.$refs.track?.setPointerCapture?.(event.pointerId)
        },

        onTrackPointerMove(event) {
            if (activeThumb === null) return
            this.setThumb(activeThumb, this.valueFromPointer(event))
        },

        onTrackPointerUp() {
            activeThumb = null
        },

        onThumbKeydown(index, event) {
            if (this.disabled || isDisabled(this.$root)) return
            const current = this.values()[index]
            const big = this.step * 10
            let next = null

            if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = current + this.step
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
                next = current - this.step
            else if (event.key === 'PageUp') next = current + big
            else if (event.key === 'PageDown') next = current - big
            else if (event.key === 'Home') next = this.min
            else if (event.key === 'End') next = this.max

            if (next !== null) {
                event.preventDefault()
                this.setThumb(index, next)
            }
        },
    }
}
