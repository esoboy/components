export function uiSidebar(config = {}) {
    return {
        open: config.defaultOpen !== false,
        mobileOpen: false,
        collapsible: config.collapsible ?? 'offcanvas',
        shortcut: config.shortcut !== false,
        _onKeydown: null,
        _mediaQuery: null,
        _onMediaChange: null,

        init() {
            this._onKeydown = (event) => {
                if (event.key === 'Escape' && this.mobileOpen) {
                    event.preventDefault()
                    this.closeMobile()
                    return
                }

                if (!this.shortcut) return
                if (
                    (event.metaKey || event.ctrlKey) &&
                    !event.shiftKey &&
                    !event.altKey &&
                    event.key.toLowerCase() === 'b'
                ) {
                    const target = event.target
                    if (
                        target instanceof HTMLElement &&
                        (target.isContentEditable ||
                            ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
                    ) {
                        return
                    }
                    event.preventDefault()
                    this.toggle()
                }
            }
            window.addEventListener('keydown', this._onKeydown)

            if (typeof window.matchMedia === 'function') {
                this._mediaQuery = window.matchMedia('(max-width: 767px)')
                this._onMediaChange = (event) => {
                    if (!event.matches && this.mobileOpen) {
                        this.mobileOpen = false
                    }
                }
                this._mediaQuery.addEventListener?.('change', this._onMediaChange)
            }
        },

        destroy() {
            if (this._onKeydown) {
                window.removeEventListener('keydown', this._onKeydown)
                this._onKeydown = null
            }
            if (this._mediaQuery && this._onMediaChange) {
                this._mediaQuery.removeEventListener?.('change', this._onMediaChange)
                this._mediaQuery = null
                this._onMediaChange = null
            }
        },

        isMobile() {
            if (this._mediaQuery) return this._mediaQuery.matches
            return typeof window.matchMedia === 'function'
                ? window.matchMedia('(max-width: 767px)').matches
                : false
        },

        toggle() {
            if (this.isMobile()) {
                this.mobileOpen = !this.mobileOpen
            } else {
                this.open = !this.open
            }
        },

        setOpen(state) {
            this.open = Boolean(state)
        },

        closeMobile() {
            this.mobileOpen = false
        },
    }
}
