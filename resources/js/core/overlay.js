import { focusElement, isDisabled, waitAnimations } from './dom.js'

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

export function uiDialog({ open = false, modal = true, dismissible = true } = {}) {
    let closeToken = 0
    let returnFocusEl = null
    let lockedPanel = null
    let backdropPointerDown = false
    let boundPanel = null

    const onPanelPointerDown = (event) => {
        backdropPointerDown = isOutsidePanel(boundPanel, event)
    }

    return {
        open: Boolean(open),
        modal: Boolean(modal),
        dismissible: Boolean(dismissible),

        init() {
            this.$nextTick(() => {
                const panel = this.$refs.panel
                if (panel) {
                    boundPanel = panel
                    panel.addEventListener('pointerdown', onPanelPointerDown)
                }
                this.$watch('open', (value) => this._sync(Boolean(value)))
                if (this.open) this._sync(true)
            })
        },

        show(trigger = null) {
            if (isDisabled(this.$root)) return
            returnFocusEl = trigger ?? document.activeElement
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
            const panel = this.$refs.panel
            if (!panel?.isConnected) return

            if (value) {
                closeToken++
                panel.removeAttribute('data-closed')
                panel.setAttribute('data-open', '')
                if (!panel.open) {
                    this.modal ? panel.showModal() : panel.show()
                    if (this.modal) {
                        lockedPanel = panel
                        lockBodyScroll(panel)
                    }
                }
                this.$dispatch('ui-open')
            } else if (panel.open) {
                const token = ++closeToken
                panel.removeAttribute('data-open')
                panel.setAttribute('data-closed', '')
                waitAnimations(panel).then(() => {
                    if (token !== closeToken || this.open || !panel.isConnected) return
                    panel.close()
                    panel.removeAttribute('data-closed')
                })
            }
        },

        destroy() {
            closeToken++
            if (boundPanel) {
                boundPanel.removeEventListener('pointerdown', onPanelPointerDown)
                boundPanel = null
            }
            if (lockedPanel) {
                unlockBodyScroll(lockedPanel)
                lockedPanel = null
            }
            const panel = this.$refs.panel
            if (panel?.open) panel.close()
        },
    }
}

export function uiPopover({ open = false, hoverDelay = 150, closeDelay = 100 } = {}) {
    let closeToken = 0
    let hoverTimer = null
    let showing = false
    let resizeObserver = null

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
                this.$watch('open', (value) => this._sync(Boolean(value)))
                if (this.open) this._sync(true)
            })
        },

        show() {
            clearTimeout(hoverTimer)
            if (isDisabled(this.$root) || isDisabled(this.$refs.trigger)) return
            this.open = true
        },

        hide(restoreFocus = false) {
            clearTimeout(hoverTimer)
            this.open = false
            if (restoreFocus) focusElement(this.$refs.trigger)
        },

        toggle() {
            this.open ? this.hide() : this.show()
        },

        scheduleOpen(delay = hoverDelay) {
            clearTimeout(hoverTimer)
            hoverTimer = setTimeout(() => this.show(), delay)
        },

        scheduleClose(delay = closeDelay) {
            clearTimeout(hoverTimer)
            hoverTimer = setTimeout(() => this.hide(), delay)
        },

        onToggle(event) {
            if (event.target !== this.$refs.panel) return
            if (event.newState === 'open' && this.$refs.panel.hasAttribute('data-closed')) return
            this.open = event.newState === 'open'
        },

        _sync(value) {
            const panel = this.$refs.panel
            if (!panel?.isConnected) return

            if (value) {
                closeToken++
                const trigger = this.$refs.trigger
                if (trigger) {
                    syncAnchorWidth(trigger, panel)
                    if (typeof ResizeObserver !== 'undefined') {
                        stopResizeObserver()
                        resizeObserver = new ResizeObserver(() => {
                            if (this.open) {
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
                    } finally {
                        showing = false
                    }
                }
                this.$dispatch('ui-open')
            } else if (panel.matches(':popover-open')) {
                stopResizeObserver()
                const token = ++closeToken
                panel.removeAttribute('data-open')
                panel.setAttribute('data-closed', '')
                waitAnimations(panel).then(() => {
                    if (token !== closeToken || this.open || !panel.isConnected) return
                    if (panel.matches(':popover-open')) panel.hidePopover()
                    panel.removeAttribute('data-closed')
                })
                this.$dispatch('ui-close')
            } else if (panel.hasAttribute('data-open') || panel.hasAttribute('data-closed')) {
                stopResizeObserver()
                panel.removeAttribute('data-open')
                panel.removeAttribute('data-closed')
                this.$dispatch('ui-close')
            } else {
                stopResizeObserver()
            }
        },

        destroy() {
            closeToken++
            clearTimeout(hoverTimer)
            stopResizeObserver()
            const panel = this.$refs.panel
            if (panel?.matches(':popover-open')) panel.hidePopover()
        },
    }
}
