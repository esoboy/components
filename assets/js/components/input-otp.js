import { createDisabledResolver, focusElement } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'

export function uiInputOtp({
    value = '',
    length = 6,
    pattern = 'numeric',
    disabled = false,
    required = false,
} = {}) {
    const maxLen = Math.max(1, Number(length))
    const disabledState = createDisabledResolver(disabled)
    let validator = null
    let syncingChars = false

    const sanitize = (str) => {
        const raw = String(str ?? '')
        if (pattern === 'numeric') return raw.replace(/\D+/g, '')
        if (pattern === 'alphanumeric') return raw.replace(/[^a-zA-Z0-9]+/g, '')
        return raw
    }

    const toChars = (str) => {
        const clean = sanitize(str).slice(0, maxLen)
        return Array.from({ length: maxLen }, (_, i) => clean[i] ?? '')
    }

    const initialChars = toChars(value)

    return {
        value: initialChars.join(''),
        chars: initialChars,
        length: maxLen,
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => this.chars.filter(Boolean).length < this.length,
                focusTarget: () => {
                    const firstEmpty = this.chars.findIndex((c) => !c)
                    const idx = firstEmpty >= 0 ? firstEmpty : this.length - 1
                    return this.slots()[idx] ?? this.slots()[0]
                },
            })
            this.$watch('value', (next) => {
                if (syncingChars) return
                this.chars = toChars(next)
            })
        },

        _commitChars(nextChars, { emitComplete = false } = {}) {
            syncingChars = true
            this.chars = nextChars
            this.value = nextChars.join('')
            this.$nextTick(() => {
                syncingChars = false
            })
            this.$dispatch('change', { value: this.value })
            if (emitComplete && nextChars.every((c) => c !== '')) {
                this.$dispatch('ui-complete', { value: this.value })
            }
        },

        charAt(index) {
            return this.chars[index] ?? ''
        },

        slots() {
            return Array.from(this.$root.querySelectorAll('[data-slot="input-otp-slot"]'))
        },

        onInput(index, event) {
            if (disabledState.check(this.$root)) return
            const raw = String(event.target.value ?? '')
            const clean = sanitize(raw)

            if (raw === '') {
                const next = [...this.chars]
                next[index] = ''
                this._commitChars(next)
                return
            }

            if (!clean) {
                event.target.value = this.chars[index] ?? ''
                return
            }

            const next = [...this.chars]
            for (let offset = 0; offset < clean.length && index + offset < this.length; offset++) {
                next[index + offset] = clean[offset]
            }
            event.target.value = next[index] ?? ''
            this._commitChars(next, { emitComplete: true })

            const nextIndex = Math.min(index + clean.length, this.length - 1)
            focusElement(this.slots()[nextIndex])
        },

        onKeydown(index, event) {
            if (disabledState.check(this.$root)) return
            if (event.key === 'Backspace') {
                if (!this.charAt(index) && index > 0) {
                    event.preventDefault()
                    const next = [...this.chars]
                    next[index - 1] = ''
                    this._commitChars(next)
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
            if (disabledState.check(this.$root)) return
            const text = sanitize(event.clipboardData?.getData('text') ?? '')
            if (!text) return
            event.preventDefault()
            const next = toChars(text)
            this._commitChars(next, { emitComplete: true })
            focusElement(this.slots()[Math.min(this.value.length, this.length - 1)])
        },

        destroy() {
            validator?.destroy()
        },
    }
}
