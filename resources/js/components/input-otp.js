import { focusElement, isDisabled } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'

export function uiInputOtp({
    value = '',
    length = 6,
    pattern = 'numeric',
    disabled = false,
    required = false,
} = {}) {
    const initial = String(value ?? '').slice(0, Number(length))
    const maxLen = Math.max(1, Number(length))
    let validator = null

    const sanitize = (str) => {
        const raw = String(str ?? '')
        if (pattern === 'numeric') return raw.replace(/\D+/g, '')
        if (pattern === 'alphanumeric') return raw.replace(/[^a-zA-Z0-9]+/g, '')
        return raw
    }

    return {
        value: sanitize(initial).slice(0, maxLen),
        length: maxLen,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => String(this.value ?? '').trim().length < this.length,
                focusTarget: () =>
                    this.slots()[Math.min(String(this.value ?? '').length, this.length - 1)] ??
                    this.slots()[0],
            })
            this.$watch('value', () => {
                if (String(this.value ?? '').trim().length >= this.length) validator?.clear()
            })
        },

        charAt(index) {
            return String(this.value ?? '')[index] ?? ''
        },

        slots() {
            return Array.from(this.$root.querySelectorAll('[data-slot="input-otp-slot"]'))
        },

        onInput(index, event) {
            if (this.disabled || isDisabled(this.$root)) return
            const clean = sanitize(event.target.value)
            const chars = Array.from({ length: this.length }, (_, i) => this.charAt(i))

            if (!clean) {
                chars[index] = ''
                this.value = chars.join('')
                return
            }

            for (let offset = 0; offset < clean.length && index + offset < this.length; offset++) {
                chars[index + offset] = clean[offset]
            }
            this.value = chars.join('')
            event.target.value = chars[index] ?? ''

            const nextIndex = Math.min(index + clean.length, this.length - 1)
            focusElement(this.slots()[nextIndex])
            this.$dispatch('ui-change', { value: this.value })
            if (this.value.length === this.length) {
                this.$dispatch('ui-complete', { value: this.value })
            }
        },

        onKeydown(index, event) {
            if (event.key === 'Backspace') {
                if (!this.charAt(index) && index > 0) {
                    event.preventDefault()
                    const chars = Array.from({ length: this.length }, (_, i) => this.charAt(i))
                    chars[index - 1] = ''
                    this.value = chars.join('')
                    focusElement(this.slots()[index - 1])
                }
            } else if (event.key === 'ArrowLeft' && index > 0) {
                event.preventDefault()
                focusElement(this.slots()[index - 1])
            } else if (event.key === 'ArrowRight' && index < this.length - 1) {
                event.preventDefault()
                focusElement(this.slots()[index + 1])
            }
        },

        onPaste(event) {
            if (this.disabled || isDisabled(this.$root)) return
            const text = sanitize(event.clipboardData?.getData('text') ?? '')
            if (!text) return
            event.preventDefault()
            this.value = text.slice(0, this.length)
            focusElement(this.slots()[Math.min(this.value.length, this.length - 1)])
            this.$dispatch('ui-change', { value: this.value })
            if (this.value.length === this.length) {
                this.$dispatch('ui-complete', { value: this.value })
            }
        },

        destroy() {
            validator?.destroy()
        },
    }
}
