import {
    focusElement,
    isDisabled,
    isEditableTarget,
    resolveFocusableTarget,
    syncTriggerAria,
    waitAnimations,
} from './dom.js'

let anchorUid = 0

/**
 * Link a Top-Layer `[popover]` panel to its trigger via native CSS Anchor Positioning
 * (`anchor-name` + `position-anchor` + `--ui-anchor-offset`).
 * Zero JS scroll/resize listeners, zero ResizeObservers, zero rAF loops.
 *
 * @param {HTMLElement|null|undefined} anchor
 * @param {HTMLElement|null|undefined} panel
 */
export function bindCssAnchor(anchor, panel) {
    if (!anchor?.isConnected || !panel?.isConnected) return
    let name = anchor.style.anchorName
    if (!name || name === 'none') {
        name = `--ui-anchor-${++anchorUid}`
        anchor.style.anchorName = name
    }
    if (panel.style.positionAnchor !== name) {
        panel.style.positionAnchor = name
    }
    const rawOffset = panel.dataset?.offset
    if (rawOffset !== undefined) {
        const parsed = Number.parseFloat(rawOffset)
        const px = `${Number.isFinite(parsed) ? Math.max(0, parsed) : 6}px`
        if (panel.style.getPropertyValue('--ui-anchor-offset') !== px) {
            panel.style.setProperty('--ui-anchor-offset', px)
        }
    }
}

// Module-level shared Escape listener for open `popover="manual"` popovers
// (Tooltip, HoverCard, Mentions). 0 open => 0 window listeners; N open => 1 listener.
const activeManualPopovers = new Set()
let manualEscapeBound = false

function onManualPopoverEscape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !activeManualPopovers.size) return
    if (
        typeof document !== 'undefined' &&
        document.querySelector('[popover="auto"]:popover-open, [popover=""]:popover-open')
    ) {
        return
    }
    event.preventDefault()
    const stack = Array.from(activeManualPopovers)
    const top = stack[stack.length - 1]
    top?.()
}

function registerManualPopoverEscape(closeFn) {
    activeManualPopovers.add(closeFn)
    if (!manualEscapeBound && typeof window !== 'undefined') {
        manualEscapeBound = true
        window.addEventListener('keydown', onManualPopoverEscape)
    }
}

function unregisterManualPopoverEscape(closeFn) {
    if (!activeManualPopovers.delete(closeFn)) return
    if (!activeManualPopovers.size && manualEscapeBound && typeof window !== 'undefined') {
        manualEscapeBound = false
        window.removeEventListener('keydown', onManualPopoverEscape)
    }
}

function isOutsidePanel(panel, event) {
    if (!panel || event.target !== panel) return false
    const rect = panel.getBoundingClientRect()
    return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
    )
}

/**
 * Find the first matching descendant owned directly by `panel` (not inside a nested `<dialog>`).
 *
 * @param {Element} panel
 * @param {string} selector
 * @returns {Element|null}
 */
function queryOwnDescendant(panel, selector) {
    for (const candidate of panel.querySelectorAll(selector)) {
        if (candidate.closest('dialog') === panel) return candidate
    }
    return null
}

export function isPickerTriggerKey(event) {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return false
    const target = event.target
    const current = event.currentTarget
    if (target === current) return true
    if (!current?.hasAttribute?.('data-custom-trigger')) return false
    if (!target || target.closest?.('[data-slot="select-clear"]')) return false
    if (isEditableTarget(target)) return false
    return true
}

const DIALOG_TITLE_SELECTOR =
    '[data-slot="dialog-title"], [data-slot="alert-dialog-title"], [data-slot="drawer-title"], [data-slot="sheet-title"]'
const DIALOG_DESC_SELECTOR =
    '[data-slot="dialog-description"], [data-slot="alert-dialog-description"], [data-slot="drawer-description"], [data-slot="sheet-description"]'

export function uiDialog({ open = false, modal = true, dismissible = true } = {}) {
    let closeToken = 0
    let returnFocusEl = null
    let backdropPointerDown = false
    let boundPanel = null
    let syncedOpen = false
    let destroyed = false
    let managedLabelledBy = false
    let managedDescribedBy = false

    const syncDialogAria = (panel) => {
        if (!panel) return
        if (managedLabelledBy || !panel.hasAttribute('aria-labelledby')) {
            const titleId = queryOwnDescendant(panel, DIALOG_TITLE_SELECTOR)?.getAttribute('id')
            if (titleId) {
                panel.setAttribute('aria-labelledby', titleId)
                managedLabelledBy = true
            } else if (managedLabelledBy) {
                panel.removeAttribute('aria-labelledby')
                managedLabelledBy = false
            }
        }
        if (managedDescribedBy || !panel.hasAttribute('aria-describedby')) {
            const descId = queryOwnDescendant(panel, DIALOG_DESC_SELECTOR)?.getAttribute('id')
            if (descId) {
                panel.setAttribute('aria-describedby', descId)
                managedDescribedBy = true
            } else if (managedDescribedBy) {
                panel.removeAttribute('aria-describedby')
                managedDescribedBy = false
            }
        }
    }

    const onPanelPointerDown = (event) => {
        backdropPointerDown = isOutsidePanel(boundPanel, event)
    }

    const ensureBoundPanel = (panel) => {
        if (boundPanel === panel) return
        if (boundPanel) {
            boundPanel.removeEventListener('pointerdown', onPanelPointerDown)
            boundPanel = null
        }
        if (panel) {
            boundPanel = panel
            panel.addEventListener('pointerdown', onPanelPointerDown)
        }
    }

    return {
        open: Boolean(open),
        modal: Boolean(modal),
        dismissible: Boolean(dismissible),

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                ensureBoundPanel(this.$refs.panel)
                syncDialogAria(this.$refs.panel)
                this.$watch('open', (value) => this._sync(Boolean(value)))
                if (this.open) this._sync(true)
            })
        },

        show(trigger = null, event = null) {
            if (destroyed || isDisabled(this.$root)) return
            returnFocusEl =
                resolveFocusableTarget(trigger, event?.target ?? null) ?? document.activeElement
            this.open = true
        },

        hide() {
            this.open = false
        },

        toggle(trigger = null) {
            this.open ? this.hide() : this.show(trigger)
        },

        onBackdropClick(event) {
            if (!this.dismissible) return
            const panel = this.$refs.panel
            ensureBoundPanel(panel)
            const startedOutside = backdropPointerDown
            backdropPointerDown = false
            if (!isOutsidePanel(panel, event)) return
            if (boundPanel && event.detail > 0 && !startedOutside) return
            this.hide()
        },

        onCancel(event) {
            event.preventDefault()
            if (this.dismissible) this.hide()
        },

        onNativeClose() {
            syncedOpen = false
            if (destroyed) return
            if (this.open) this.open = false
            this.$dispatch('ui-close')
            if (returnFocusEl?.isConnected) {
                focusElement(returnFocusEl)
                returnFocusEl = null
            }
        },

        _sync(value) {
            if (destroyed) return
            const panel = this.$refs.panel
            if (!panel?.isConnected) return
            ensureBoundPanel(panel)

            if (value) {
                if (syncedOpen && panel.open) return
                closeToken++
                syncDialogAria(panel)
                if (
                    !returnFocusEl &&
                    document.activeElement &&
                    document.activeElement !== document.body
                ) {
                    returnFocusEl = document.activeElement
                }
                panel.removeAttribute('data-closed')
                panel.setAttribute('data-open', '')
                if (!panel.open) {
                    try {
                        this.modal ? panel.showModal() : panel.show()
                    } catch {
                        panel.removeAttribute('data-open')
                        syncedOpen = false
                        return
                    }
                }
                syncedOpen = true
                this.$dispatch('ui-open')
            } else if (panel.open) {
                syncedOpen = false
                const token = ++closeToken
                panel.removeAttribute('data-open')
                panel.setAttribute('data-closed', '')
                waitAnimations(panel).then(() => {
                    if (destroyed || token !== closeToken || this.open || !panel.isConnected) return
                    try {
                        if (panel.open) panel.close()
                    } catch {}
                    panel.removeAttribute('data-closed')
                })
            } else {
                syncedOpen = false
            }
        },

        destroy() {
            destroyed = true
            syncedOpen = false
            returnFocusEl = null
            closeToken++
            ensureBoundPanel(null)
            const panel = this.$refs.panel
            if (panel?.open) {
                try {
                    panel.close()
                } catch {}
            }
        },
    }
}

export function uiPopover({ open = false, hoverDelay = 150, closeDelay = 100 } = {}) {
    let closeToken = 0
    let hoverTimer = null
    let showing = false
    let escapeHandler = null
    let syncedOpen = false
    let destroyed = false

    const resolveAnchor = (ctx, panel) => {
        const refName = panel?.dataset?.anchor || 'trigger'
        return ctx.$refs?.[refName] ?? null
    }

    const hasAnchorConfig = (panel) =>
        Boolean(
            panel &&
            (panel.hasAttribute('data-side') ||
                panel.hasAttribute('data-align') ||
                panel.hasAttribute('data-offset') ||
                panel.hasAttribute('data-anchor')),
        )

    const stopEscape = () => {
        if (escapeHandler) {
            unregisterManualPopoverEscape(escapeHandler)
            escapeHandler = null
        }
    }

    return {
        open: Boolean(open),

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                syncTriggerAria(this.$refs?.trigger, this.open)
                this.$watch('open', (value) => {
                    if (destroyed) return
                    syncTriggerAria(this.$refs?.trigger, Boolean(value))
                    this._sync(Boolean(value))
                })
                if (this.open) this._sync(true)
            })
        },

        show() {
            clearTimeout(hoverTimer)
            if (
                destroyed ||
                isDisabled(this.$root) ||
                (this.$refs.trigger && isDisabled(this.$refs.trigger))
            ) {
                return
            }
            this.open = true
        },

        hide(restoreFocus = false) {
            clearTimeout(hoverTimer)
            this.open = false
            if (restoreFocus) focusElement(resolveFocusableTarget(this.$refs.trigger))
        },

        toggle() {
            this.open ? this.hide() : this.show()
        },

        reposition() {
            if (destroyed || !this.open) return
            const panel = this.$refs.panel
            if (!panel?.isConnected || !hasAnchorConfig(panel)) return
            bindCssAnchor(resolveAnchor(this, panel), panel)
        },

        scheduleOpen(delay = hoverDelay) {
            clearTimeout(hoverTimer)
            hoverTimer = setTimeout(() => {
                if (!destroyed) this.show()
            }, delay)
        },

        scheduleClose(delay = closeDelay) {
            clearTimeout(hoverTimer)
            hoverTimer = setTimeout(() => {
                if (!destroyed) this.hide()
            }, delay)
        },

        onToggle(event) {
            if (destroyed || event.target !== this.$refs.panel) return
            if (event.newState === 'open' && this.$refs.panel.hasAttribute('data-closed')) return
            this.open = event.newState === 'open'
        },

        _sync(value) {
            if (destroyed) return
            const panel = this.$refs.panel
            if (!panel?.isConnected) return

            if (value) {
                if (
                    syncedOpen &&
                    panel.matches(':popover-open') &&
                    !panel.hasAttribute('data-closed')
                ) {
                    return
                }
                closeToken++
                const anchor = resolveAnchor(this, panel)
                if (anchor && hasAnchorConfig(panel)) {
                    bindCssAnchor(anchor, panel)
                }
                panel.removeAttribute('data-closed')
                panel.setAttribute('data-open', '')
                if (!showing && !panel.matches(':popover-open')) {
                    showing = true
                    try {
                        panel.showPopover()
                    } catch {
                        panel.removeAttribute('data-open')
                        stopEscape()
                        syncedOpen = false
                        return
                    } finally {
                        showing = false
                    }
                }
                if (panel.getAttribute('popover') === 'manual' && !escapeHandler) {
                    escapeHandler = () => {
                        if (!destroyed && this.open) this.hide()
                    }
                    registerManualPopoverEscape(escapeHandler)
                }
                syncedOpen = true
                this.$dispatch('ui-open')
            } else if (panel.matches(':popover-open')) {
                syncedOpen = false
                stopEscape()
                const token = ++closeToken
                panel.removeAttribute('data-open')
                panel.setAttribute('data-closed', '')
                waitAnimations(panel).then(() => {
                    if (destroyed || token !== closeToken || this.open || !panel.isConnected) return
                    try {
                        if (panel.matches(':popover-open')) panel.hidePopover()
                    } catch {}
                    panel.removeAttribute('data-closed')
                })
                this.$dispatch('ui-close')
            } else if (panel.hasAttribute('data-open') || panel.hasAttribute('data-closed')) {
                syncedOpen = false
                stopEscape()
                panel.removeAttribute('data-open')
                panel.removeAttribute('data-closed')
                this.$dispatch('ui-close')
            } else {
                syncedOpen = false
                stopEscape()
            }
        },

        destroy() {
            destroyed = true
            syncedOpen = false
            closeToken++
            clearTimeout(hoverTimer)
            stopEscape()
            const panel = this.$refs.panel
            if (panel?.matches(':popover-open')) {
                try {
                    panel.hidePopover()
                } catch {}
            }
        },
    }
}
