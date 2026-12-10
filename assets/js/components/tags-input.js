import { createDisabledResolver } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { isComposingEvent } from '../core/search.js'

export function uiTagsInput({
    value = [],
    max = null,
    allowDuplicates = false,
    disabled = false,
    required = false,
} = {}) {
    const initial = Array.isArray(value) ? [...value] : []
    const disabledState = createDisabledResolver(disabled)
    let validator = null

    return {
        value: [...initial],
        draft: '',
        max: max ? Number(max) : null,
        allowDuplicates: Boolean(allowDuplicates),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            disabledState.init(this.$root)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !Array.isArray(this.value) || this.value.length === 0,
                focusTarget: () => this.$refs.draft,
            })
        },

        add(raw = this.draft) {
            if (disabledState.check(this.$root)) return
            const tag = String(raw ?? '').trim()
            if (!tag) return
            const list = Array.isArray(this.value) ? [...this.value] : []
            if (this.max && list.length >= this.max) return
            if (!this.allowDuplicates && list.includes(tag)) {
                this.draft = ''
                return
            }
            list.push(tag)
            this.value = list
            this.draft = ''
            this.$dispatch('change', { value: this.value })
        },

        remove(index) {
            if (disabledState.check(this.$root)) return
            const list = Array.isArray(this.value) ? [...this.value] : []
            if (index < 0 || index >= list.length) return
            list.splice(index, 1)
            this.value = list
            this.$dispatch('change', { value: this.value })
        },

        onKeydown(event) {
            if (isComposingEvent(event)) return
            if (event.key === 'Enter' || event.key === ',') {
                event.preventDefault()
                this.add()
            } else if (
                event.key === 'Backspace' &&
                this.draft === '' &&
                Array.isArray(this.value) &&
                this.value.length > 0
            ) {
                this.remove(this.value.length - 1)
            }
        },

        destroy() {
            validator?.destroy()
        },
    }
}
