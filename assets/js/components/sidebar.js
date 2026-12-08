import { isComposingEvent } from '../core/search.js'

function isEditableShortcutTarget(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target]
    for (const node of path) {
        if (!(node instanceof HTMLElement)) continue
        const tag = node.tagName
        if (
            node.isContentEditable ||
            tag === 'INPUT' ||
            tag === 'TEXTAREA' ||
            tag === 'SELECT' ||
            tag === 'ESOBOY-EDITOR' ||
            node.dataset?.slot === 'editor'
        ) {
            return true
        }
    }
    return false
}

const MOBILE_MEDIA_QUERY = '(max-width: 767px)'

function matchMobileViewport() {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(MOBILE_MEDIA_QUERY).matches
        : false
}

export function uiSidebar(config = {}) {
    return {
        open: config.defaultOpen !== false,
        mobileOpen: false,
        mobile: matchMobileViewport(),
        collapsible: config.collapsible ?? 'offcanvas',
        shortcut: config.shortcut !== false,
        _onKeydown: null,
        _mediaQuery: null,
        _onMediaChange: null,

        _keydownBound: false,

        _syncKeydownBinding() {
            const shouldBind = this.shortcut || this.mobileOpen
            if (shouldBind && !this._keydownBound && this._onKeydown) {
                window.addEventListener('keydown', this._onKeydown)
                this._keydownBound = true
            } else if (!shouldBind && this._keydownBound && this._onKeydown) {
                window.removeEventListener('keydown', this._onKeydown)
                this._keydownBound = false
            }
        },

        init() {
            this._onKeydown = (event) => {
                if (event.defaultPrevented || isComposingEvent(event)) return

                if (event.key === 'Escape' && this.mobileOpen) {
                    if (
                        typeof document !== 'undefined' &&
                        document.querySelector('dialog[open], [popover]:popover-open')
                    ) {
                        return
                    }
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
                    if (isEditableShortcutTarget(event)) return
                    event.preventDefault()
                    this.toggle()
                }
            }
            this._syncKeydownBinding()
            this.$watch('mobileOpen', () => this._syncKeydownBinding())

            if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
                this._mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY)
                this.mobile = this._mediaQuery.matches
                this._onMediaChange = (event) => {
                    this.mobile = event.matches
                    if (!event.matches && this.mobileOpen) {
                        this.mobileOpen = false
                    }
                }
                this._mediaQuery.addEventListener?.('change', this._onMediaChange)
            }
        },

        destroy() {
            if (this._keydownBound && this._onKeydown) {
                window.removeEventListener('keydown', this._onKeydown)
                this._keydownBound = false
            }
            this._onKeydown = null
            if (this._mediaQuery && this._onMediaChange) {
                this._mediaQuery.removeEventListener?.('change', this._onMediaChange)
                this._mediaQuery = null
                this._onMediaChange = null
            }
        },

        get sidebarOpen() {
            return this.open
        },

        get sidebarMobileOpen() {
            return this.mobileOpen
        },

        isMobile() {
            const current = this.mobile
            const matches = this._mediaQuery ? this._mediaQuery.matches : matchMobileViewport()
            if (current !== matches) {
                this.mobile = matches
            }
            return matches
        },

        isSidebarMobile() {
            return this.isMobile()
        },

        toggle() {
            if (this.isMobile()) {
                this.mobileOpen = !this.mobileOpen
            } else {
                this.open = !this.open
            }
        },

        toggleSidebar() {
            this.toggle()
        },

        setOpen(state) {
            this.open = Boolean(state)
        },

        closeMobile() {
            this.mobileOpen = false
        },

        closeSidebarMobile() {
            this.closeMobile()
        },
    }
}
