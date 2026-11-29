import { isDisabled } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'

export function uiTagsInput({
    value = [],
    max = null,
    allowDuplicates = false,
    disabled = false,
    required = false,
} = {}) {
    const initial = Array.isArray(value) ? [...value] : []
    let validator = null

    return {
        value: [...initial],
        draft: '',
        max: max ? Number(max) : null,
        allowDuplicates: Boolean(allowDuplicates),
        disabled: Boolean(disabled),
        required: Boolean(required),

        init() {
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => !Array.isArray(this.value) || this.value.length === 0,
                focusTarget: () => this.$refs.draft,
            })
            this.$watch('value', () => {
                if (Array.isArray(this.value) && this.value.length > 0) validator?.clear()
            })
        },

        add(raw = this.draft) {
            if (this.disabled || isDisabled(this.$root)) return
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
            this.$dispatch('ui-change', { value: this.value })
        },

        remove(index) {
            if (this.disabled || isDisabled(this.$root)) return
            const list = Array.isArray(this.value) ? [...this.value] : []
            list.splice(index, 1)
            this.value = list
            this.$dispatch('ui-change', { value: this.value })
        },

        onKeydown(event) {
            if (event.key === 'Enter' || event.key === ',') {
                event.preventDefault()
                this.add()
            } else if (event.key === 'Backspace' && this.draft === '' && this.value.length > 0) {
                this.remove(this.value.length - 1)
            }
        },

        destroy() {
            validator?.destroy()
        },
    }
}
