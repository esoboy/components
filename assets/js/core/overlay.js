import {
    computeTopLayerPosition,
    positionAnchoredElement,
    syncAnchorWidth,
    trackAnchoredElement,
} from './anchor.js'
import { focusElement, isDisabled, isRtl, resolveFocusableTarget, waitAnimations } from './dom.js'

export { computeTopLayerPosition }

const activeModals = new Set()
let savedOverflow = ''
let savedPaddingRight = ''

function lockBodyScroll(panel) {
    if (!activeModals.size) {
        const root = document.documentElement
        savedOverflow = root.style.overflow
        savedPaddingRight = root.style.paddingRight
        const scrollbarWidth = window.innerWidth - root.clientWidth
        if (scrollbarWidth > 0) {
            const currentPad = Number.parseFloat(getComputedStyle(root).paddingRight) || 0
            root.style.paddingRight = `${currentPad + scrollbarWidth}px`
        }
        root.style.overflow = 'hidden'
    }
    activeModals.add(panel)
}

function unlockBodyScroll(panel) {
    if (!activeModals.delete(panel) || activeModals.size) return
    const root = document.documentElement
    root.style.overflow = savedOverflow
    root.style.paddingRight = savedPaddingRight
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

export function isPickerTriggerKey(event) {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) return false
    const target = event.target
    const current = event.currentTarget
    if (target === current) return true
    if (!current?.hasAttribute?.('data-custom-trigger')) return false
    if (!target || target.closest?.('[data-slot="select-clear"]')) return false
    if (target.matches?.('input, textarea, select') || target.isContentEditable) return false
    return true
}

export function uiDialog({ open = false, modal = true, dismissible = true } = {}) {
    let closeToken = 0
    let returnFocusEl = null
    let lockedPanel = null
    let backdropPointerDown = false
    let boundPanel = null
    let syncedOpen = false
    let destroyed = false
    let managedLabelledBy = false
    let managedDescribedBy = false

    const syncDialogAria = (panel) => {
        if (!panel) return
        if (managedLabelledBy || !panel.hasAttribute('aria-labelledby')) {
            const titleId = panel
                .querySelector(
                    '[data-slot="dialog-title"], [data-slot="alert-dialog-title"], [data-slot="drawer-title"], [data-slot="sheet-title"]',
                )
                ?.getAttribute('id')
            if (titleId) {
                panel.setAttribute('aria-labelledby', titleId)
                managedLabelledBy = true
            } else if (managedLabelledBy) {
                panel.removeAttribute('aria-labelledby')
                managedLabelledBy = false
            }
        }
        if (managedDescribedBy || !panel.hasAttribute('aria-describedby')) {
            const descId = panel
                .querySelector(
                    '[data-slot="dialog-description"], [data-slot="alert-dialog-description"], [data-slot="drawer-description"], [data-slot="sheet-description"]',
                )
                ?.getAttribute('id')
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
            if (isDisabled(this.$root)) return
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
            if (lockedPanel) {
                unlockBodyScroll(lockedPanel)
                lockedPanel = null
            }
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
                    if (this.modal) {
                        lockedPanel = panel
                        lockBodyScroll(panel)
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
            closeToken++
            ensureBoundPanel(null)
            if (lockedPanel) {
                unlockBodyScroll(lockedPanel)
                lockedPanel = null
            }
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
    let stopAnchorTracking = () => {}
    let trackedDirectivePanel = null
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

    const buildAnchorConfig = (ctx, panel) => {
        const shouldPosition = hasAnchorConfig(panel)
        return {
            getAnchor: () => resolveAnchor(ctx, ctx.$refs.panel),
            getOptions: (currentPanel) => {
                const rawOffset = Number.parseFloat(currentPanel.dataset.offset ?? '6')
                return {
                    side: currentPanel.dataset.side || 'bottom',
                    align: currentPanel.dataset.align || 'center',
                    offset: Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 6,
                    rtl: isRtl(currentPanel),
                }
            },
            syncWidth: true,
            position: shouldPosition,
            requirePopoverOpen: true,
        }
    }

    const stopTracking = () => {
        stopAnchorTracking()
        stopAnchorTracking = () => {}
        if (trackedDirectivePanel) {
            trackedDirectivePanel._x_ui_anchor_stop?.()
            trackedDirectivePanel = null
        }
        if (escapeHandler) {
            unregisterManualPopoverEscape(escapeHandler)
            escapeHandler = null
        }
    }

    const syncTriggerAria = (ctx, isOpen) => {
        const trigger = ctx.$refs?.trigger
        if (!trigger || trigger.tagName !== 'DIV' || trigger.hasAttribute('role')) return
        const target = resolveFocusableTarget(trigger)
        if (!target || target === trigger) return

        if (trigger.hasAttribute('data-aria-expanded-proxy')) {
            target.setAttribute('aria-expanded', String(Boolean(isOpen)))
        }
        const haspopup = trigger.getAttribute('data-aria-haspopup-proxy')
        if (haspopup && !target.hasAttribute('aria-haspopup')) {
            target.setAttribute('aria-haspopup', haspopup)
        }
        const describedBy = trigger.getAttribute('data-aria-describedby-proxy')
        if (describedBy) {
            const existing = (target.getAttribute('aria-describedby') ?? '')
                .split(/\s+/)
                .filter(Boolean)
            if (!existing.includes(describedBy)) {
                target.setAttribute('aria-describedby', [...existing, describedBy].join(' '))
            }
        }
    }

    return {
        open: Boolean(open),

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                syncTriggerAria(this, this.open)
                this.$watch('open', (value) => {
                    syncTriggerAria(this, Boolean(value))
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
            if (!panel?.isConnected) return
            if (typeof panel._x_ui_anchor_sync === 'function') {
                panel._x_ui_anchor_sync()
                return
            }
            if (hasAnchorConfig(panel)) {
                positionAnchoredElement(panel, buildAnchorConfig(this, panel))
            }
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
            if (event.target !== this.$refs.panel) return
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
                if (anchor) {
                    syncAnchorWidth(anchor, panel)
                }
                panel.removeAttribute('data-closed')
                panel.setAttribute('data-open', '')
                if (!showing && !panel.matches(':popover-open')) {
                    showing = true
                    try {
                        panel.showPopover()
                    } catch {
                        panel.removeAttribute('data-open')
                        stopTracking()
                        syncedOpen = false
                        return
                    } finally {
                        showing = false
                    }
                }
                if (typeof panel._x_ui_anchor_sync === 'function') {
                    trackedDirectivePanel = panel
                    panel._x_ui_anchor_sync()
                } else if (anchor) {
                    const config = buildAnchorConfig(this, panel)
                    if (config.position) {
                        positionAnchoredElement(panel, config)
                    }
                    stopAnchorTracking()
                    stopAnchorTracking = trackAnchoredElement(panel, config)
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
                stopTracking()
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
                stopTracking()
                panel.removeAttribute('data-open')
                panel.removeAttribute('data-closed')
                this.$dispatch('ui-close')
            } else {
                syncedOpen = false
                stopTracking()
            }
        },

        destroy() {
            destroyed = true
            syncedOpen = false
            closeToken++
            clearTimeout(hoverTimer)
            stopTracking()
            const panel = this.$refs.panel
            if (panel?.matches(':popover-open')) {
                try {
                    panel.hidePopover()
                } catch {}
            }
        },
    }
}
