import {
    clamp,
    focusElement,
    isDisabled,
    isEditableTarget,
    isRtl,
    visibleItems,
} from '../core/dom.js'
import { createTypeahead, navigateItems } from '../core/keyboard.js'
import { uiPopover } from '../core/overlay.js'

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'

function ownMenuItems(panel) {
    return visibleItems(panel, ITEM_SELECTOR).filter((el) => el.closest('[role="menu"]') === panel)
}

export function uiMenu({ open = false } = {}) {
    const base = uiPopover({ open })
    const typeahead = createTypeahead()
    let destroyed = false
    let rootEl = null
    let onChildSelect = null

    return {
        ...base,

        init() {
            base.init.call(this)
            rootEl = this.$root
            if (rootEl) {
                onChildSelect = (event) => {
                    if (event.detail?.source && event.detail.source !== rootEl && this.open) {
                        this.hide(true)
                    }
                }
                rootEl.addEventListener('ui-menu-selected', onChildSelect)
            }
        },

        openMenu(focus = 'first') {
            if (isDisabled(this.$root) || (this.$refs.trigger && isDisabled(this.$refs.trigger))) {
                return
            }
            this.show()
            this._sync(true)
            const panel = this.$refs.panel
            if (!panel) return
            const items = ownMenuItems(panel)
            if (focus === 'last') focusElement(items.at(-1) ?? panel)
            else if (focus === 'first') focusElement(items[0] ?? panel)
            else focusElement(panel)
        },

        openAt(event) {
            if (isDisabled(this.$root)) return
            event.preventDefault()
            const panel = this.$refs.panel
            if (!panel) return
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                if (destroyed || !this.open) return
                const width = panel.offsetWidth || 180
                const height = panel.offsetHeight || 120
                const left = clamp(event.clientX, 8, Math.max(8, window.innerWidth - width - 8))
                const top = clamp(event.clientY, 8, Math.max(8, window.innerHeight - height - 8))
                panel.style.position = 'fixed'
                panel.style.left = `${left}px`
                panel.style.top = `${top}px`
                const items = ownMenuItems(panel)
                focusElement(items[0] ?? panel)
            })
        },

        onMenubarTriggerEnter(event) {
            if (
                event.pointerType !== 'touch' &&
                !this.open &&
                this.$el
                    ?.closest?.('[data-slot="menubar"]')
                    ?.querySelector('[data-slot="menubar-content"]:popover-open')
            ) {
                this.openMenu('first')
            }
        },

        onTriggerKeydown(event) {
            if (isDisabled(event.currentTarget)) return
            const target = event.target
            if (
                target !== event.currentTarget &&
                (isDisabled(target) || isEditableTarget(target))
            ) {
                return
            }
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
                        const step = (event.key === 'ArrowRight' ? 1 : -1) * (isRtl(bar) ? -1 : 1)
                        const next = triggers[(idx + step + triggers.length) % triggers.length]
                        this.hide(false)
                        next?.focus()
                        next?.click()
                        return
                    }
                }
            }
            const items = ownMenuItems(panel)
            if (navigateItems(event, items, { orientation: 'vertical', loop: true })) return
            typeahead.match(event, items)
        },

        selectItem(keepOpen = false, event = null) {
            const target =
                event?.currentTarget ?? event?.target?.closest?.('[data-slot="menu-item"]')
            if (target && isDisabled(target)) return
            if (!keepOpen) {
                this.hide(true)
                this.$dispatch('ui-menu-selected', { source: this.$root })
            }
        },

        destroy() {
            destroyed = true
            if (rootEl && onChildSelect) {
                rootEl.removeEventListener('ui-menu-selected', onChildSelect)
                onChildSelect = null
                rootEl = null
            }
            typeahead.reset()
            base.destroy.call(this)
        },
    }
}

export function uiMenubar() {
    return {
        onBarKeydown(event) {
            const triggers = visibleItems(this.$root, '[data-slot="menubar-trigger"]')
            navigateItems(event, triggers, { orientation: 'horizontal', loop: true })
        },
    }
}
