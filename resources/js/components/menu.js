import { clamp, focusElement, visibleItems } from '../core/dom.js'
import { createTypeahead, navigateItems } from '../core/keyboard.js'
import { uiPopover } from '../core/overlay.js'

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'

export function uiMenu({ open = false, context = false } = {}) {
    const base = uiPopover({ open })
    const typeahead = createTypeahead()

    return {
        ...base,
        context: Boolean(context),

        openMenu(focus = 'first') {
            this.show()
            this._sync(true)
            const panel = this.$refs.panel
            if (!panel) return
            const items = visibleItems(panel, ITEM_SELECTOR)
            if (focus === 'last') focusElement(items.at(-1) ?? panel)
            else if (focus === 'first') focusElement(items[0] ?? panel)
            else focusElement(panel)
        },

        openAt(event) {
            event.preventDefault()
            const panel = this.$refs.panel
            if (!panel) return
            this.show()
            this.$nextTick(() => {
                const width = panel.offsetWidth || 180
                const height = panel.offsetHeight || 120
                const left = clamp(event.clientX, 8, Math.max(8, window.innerWidth - width - 8))
                const top = clamp(event.clientY, 8, Math.max(8, window.innerHeight - height - 8))
                panel.style.position = 'fixed'
                panel.style.left = `${left}px`
                panel.style.top = `${top}px`
                const items = visibleItems(panel, ITEM_SELECTOR)
                focusElement(items[0] ?? panel)
            })
        },

        onTriggerKeydown(event) {
            if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                this.openMenu('first')
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                this.openMenu('last')
            }
        },

        onMenuKeydown(event) {
            const panel = this.$refs.panel
            if (!panel) return
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.hide(true)
                return
            }
            if (event.key === 'Tab') {
                this.hide(false)
                return
            }
            if (
                panel.dataset.slot === 'menubar-content' &&
                (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
                !event.target?.closest('[data-slot="menu-sub-trigger"]')
            ) {
                const bar = this.$root.closest('[data-slot="menubar"]')
                if (bar) {
                    const triggers = visibleItems(bar, '[data-slot="menubar-trigger"]')
                    const idx = triggers.indexOf(this.$refs.trigger)
                    if (idx >= 0 && triggers.length > 1) {
                        event.preventDefault()
                        event.stopPropagation()
                        const step = event.key === 'ArrowRight' ? 1 : -1
                        const next = triggers[(idx + step + triggers.length) % triggers.length]
                        this.hide(false)
                        next?.focus()
                        next?.click()
                        return
                    }
                }
            }
            const items = visibleItems(panel, ITEM_SELECTOR)
            if (navigateItems(event, items, { orientation: 'vertical', loop: true })) return
            typeahead.match(event, items)
        },

        selectItem(keepOpen = false) {
            if (!keepOpen) this.hide(true)
        },

        destroy() {
            typeahead.reset()
            base.destroy.call(this)
        },
    }
}

export function uiMenubar() {
    return {
        active: null,

        open(name) {
            this.active = name
        },

        toggle(name) {
            this.active = this.active === name ? null : name
        },

        closeAll() {
            this.active = null
        },

        onBarKeydown(event) {
            const triggers = visibleItems(this.$root, '[data-slot="menubar-trigger"]')
            const target = navigateItems(event, triggers, { orientation: 'horizontal', loop: true })
            if (target && this.active !== null) {
                this.active = target.dataset.menu ?? null
            }
        },
    }
}
