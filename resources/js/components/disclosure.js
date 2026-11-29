import { isDisabled, visibleItems } from '../core/dom.js'
import { navigateItems } from '../core/keyboard.js'

export function uiDisclosure({ open = false, disabled = false } = {}) {
    return {
        open: Boolean(open),
        disabled: Boolean(disabled),

        toggle() {
            if (this.disabled || isDisabled(this.$root)) return
            this.open = !this.open
            this.$dispatch('ui-change', { open: this.open })
        },
    }
}

export function uiAccordion({ value = null, multiple = false, collapsible = true } = {}) {
    return {
        value: multiple ? (Array.isArray(value) ? [...value] : value ? [value] : []) : value,
        multiple: Boolean(multiple),
        collapsible: Boolean(collapsible),

        isOpen(item) {
            const key = String(item)
            if (this.multiple) {
                return Array.isArray(this.value) && this.value.map(String).includes(key)
            }
            return this.value !== null && this.value !== undefined && String(this.value) === key
        },

        toggle(item) {
            const key = String(item)
            if (this.multiple) {
                const list = Array.isArray(this.value) ? [...this.value] : []
                const index = list.findIndex((entry) => String(entry) === key)
                if (index >= 0) list.splice(index, 1)
                else list.push(item)
                this.value = list
            } else if (this.isOpen(item)) {
                if (this.collapsible) this.value = null
            } else {
                this.value = item
            }
            this.$dispatch('ui-change', { value: this.value })
        },

        onTriggerKeydown(event, item = null) {
            if (
                item !== null &&
                event.target === event.currentTarget &&
                (event.key === 'Enter' || event.key === ' ')
            ) {
                event.preventDefault()
                if (!isDisabled(event.currentTarget)) this.toggle(item)
                return
            }
            const triggers = visibleItems(this.$root, '[data-slot="accordion-trigger"]')
            navigateItems(event, triggers, { orientation: 'vertical', loop: true })
        },
    }
}
