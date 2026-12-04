import { isDisabled, resolveFocusableTarget, visibleItems } from '../core/dom.js'
import { navigateItems } from '../core/keyboard.js'
import { hasScalarValue, hasValue, toggleListValue } from '../core/value.js'

export function uiDisclosure({ open = false, disabled = false } = {}) {
    const syncTriggerAria = (ctx, isOpen) => {
        const trigger = ctx.$refs?.trigger
        if (!trigger || trigger.tagName !== 'DIV' || trigger.hasAttribute('role')) return
        const target = resolveFocusableTarget(trigger)
        if (target && target !== trigger && trigger.hasAttribute('data-aria-expanded-proxy')) {
            target.setAttribute('aria-expanded', String(Boolean(isOpen)))
        }
    }

    return {
        open: Boolean(open),
        disabled: Boolean(disabled),

        init() {
            this.$nextTick(() => {
                syncTriggerAria(this, this.open)
                this.$watch('open', (value) => syncTriggerAria(this, Boolean(value)))
            })
        },

        toggle() {
            if (this.disabled || isDisabled(this.$root)) return
            this.open = !this.open
            this.$dispatch('change', { open: this.open })
        },
    }
}

export function uiAccordion({ value = null, multiple = false, collapsible = true } = {}) {
    return {
        value: multiple
            ? Array.isArray(value)
                ? [...value]
                : hasScalarValue(value)
                  ? [value]
                  : []
            : value,
        multiple: Boolean(multiple),
        collapsible: Boolean(collapsible),

        isOpen(item) {
            const key = String(item)
            if (this.multiple) {
                return hasValue(this.value, key)
            }
            return hasScalarValue(this.value) && String(this.value) === key
        },

        toggle(item) {
            if (isDisabled(this.$root)) return
            if (this.multiple) {
                this.value = toggleListValue(this.value, item)
            } else if (this.isOpen(item)) {
                if (this.collapsible) this.value = null
            } else {
                this.value = item
            }
            this.$dispatch('change', { value: this.value })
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
            const triggers = visibleItems(this.$root, '[data-slot="accordion-trigger"]').filter(
                (el) => el.closest('[data-slot="accordion"]') === this.$root,
            )
            navigateItems(event, triggers, { orientation: 'vertical', loop: true })
        },
    }
}
