import { focusElement, isDisabled, resolveFocusableTarget, waitAnimations } from './dom.js'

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
    let resizeObserver = null
    let syncedOpen = false
    let destroyed = false

    const stopResizeObserver = () => {
        resizeObserver?.disconnect()
        resizeObserver = null
    }

    const syncAnchorWidth = (trigger, panel) => {
        if (!trigger?.isConnected || !panel?.isConnected) return
        const width = Math.round(trigger.getBoundingClientRect().width * 100) / 100
        if (width > 0) {
            panel.style.setProperty('--anchor-width', `${width}px`)
        }
    }

    return {
        open: Boolean(open),

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                this.$watch('open', (value) => this._sync(Boolean(value)))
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
                const trigger = this.$refs.trigger
                if (trigger) {
                    syncAnchorWidth(trigger, panel)
                    if (typeof ResizeObserver !== 'undefined') {
                        stopResizeObserver()
                        resizeObserver = new ResizeObserver(() => {
                            if (!destroyed && this.open) {
                                syncAnchorWidth(this.$refs.trigger, this.$refs.panel)
                            }
                        })
                        resizeObserver.observe(trigger)
                    }
                }
                panel.removeAttribute('data-closed')
                panel.setAttribute('data-open', '')
                if (!showing && !panel.matches(':popover-open')) {
                    showing = true
                    try {
                        panel.showPopover()
                    } catch {
                        panel.removeAttribute('data-open')
                        stopResizeObserver()
                        syncedOpen = false
                        return
                    } finally {
                        showing = false
                    }
                }
                syncedOpen = true
                this.$dispatch('ui-open')
            } else if (panel.matches(':popover-open')) {
                syncedOpen = false
                stopResizeObserver()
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
                stopResizeObserver()
                panel.removeAttribute('data-open')
                panel.removeAttribute('data-closed')
                this.$dispatch('ui-close')
            } else {
                syncedOpen = false
                stopResizeObserver()
            }
        },

        destroy() {
            destroyed = true
            syncedOpen = false
            closeToken++
            clearTimeout(hoverTimer)
            stopResizeObserver()
            const panel = this.$refs.panel
            if (panel?.matches(':popover-open')) {
                try {
                    panel.hidePopover()
                } catch {}
            }
        },
    }
}
