export function uiMessageScroller(config = {}) {
    return {
        threshold: Number(config.threshold ?? 48),
        autoScroll: config.autoScroll !== false,
        atBottom: true,
        hasNew: false,
        _scrollingToBottom: false,
        _scrollTimer: null,
        _lastScrollHeight: 0,
        _observer: null,
        _resizeObserver: null,

        init() {
            this.$nextTick(() => {
                const viewport = this.$refs.viewport
                if (!viewport) return

                this._lastScrollHeight = viewport.scrollHeight

                if (this.autoScroll) {
                    this.scrollToBottom('instant')
                } else {
                    this.measure()
                }

                if (typeof MutationObserver !== 'undefined') {
                    this._observer = new MutationObserver((mutations) => {
                        const prevHeight = this._lastScrollHeight
                        const nextHeight = viewport.scrollHeight
                        this._lastScrollHeight = nextHeight
                        const addedNodes = mutations.some((m) => m.addedNodes.length > 0)

                        if (this.autoScroll && (this.atBottom || this._scrollingToBottom)) {
                            this.scrollToBottom('instant')
                        } else {
                            if (nextHeight > prevHeight || addedNodes) {
                                this.hasNew = true
                            }
                            this.measure()
                        }
                    })
                    this._observer.observe(viewport, {
                        childList: true,
                        subtree: true,
                        characterData: true,
                    })
                }

                if (typeof ResizeObserver !== 'undefined') {
                    this._resizeObserver = new ResizeObserver(() => {
                        this._lastScrollHeight = viewport.scrollHeight
                        if (this.autoScroll && this.atBottom) {
                            this.scrollToBottom('instant')
                        } else {
                            this.measure()
                        }
                    })
                    this._resizeObserver.observe(viewport)
                }
            })
        },

        destroy() {
            clearTimeout(this._scrollTimer)
            this._observer?.disconnect()
            this._observer = null
            this._resizeObserver?.disconnect()
            this._resizeObserver = null
        },

        measure() {
            const viewport = this.$refs.viewport
            if (!viewport) return
            const remaining = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
            const isNearBottom = remaining <= this.threshold
            this.atBottom = isNearBottom
            if (isNearBottom) {
                this.hasNew = false
            }
        },

        onUserInterrupt() {
            if (!this._scrollingToBottom) return
            this._scrollingToBottom = false
            clearTimeout(this._scrollTimer)
            this.measure()
        },

        onScroll() {
            const viewport = this.$refs.viewport
            if (!viewport) return
            const remaining = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
            const isNearBottom = remaining <= this.threshold

            if (this._scrollingToBottom) {
                if (isNearBottom) {
                    this._scrollingToBottom = false
                    clearTimeout(this._scrollTimer)
                    this.atBottom = true
                    this.hasNew = false
                }
                return
            }

            this.atBottom = isNearBottom
            if (isNearBottom) {
                this.hasNew = false
            }
        },

        scrollToBottom(behavior = 'smooth') {
            const viewport = this.$refs.viewport
            if (!viewport) return
            clearTimeout(this._scrollTimer)
            this.hasNew = false
            this.atBottom = true

            if (behavior === 'smooth') {
                this._scrollingToBottom = true
                this._scrollTimer = setTimeout(() => {
                    this._scrollingToBottom = false
                    this.measure()
                }, 650)
            } else {
                this._scrollingToBottom = false
            }

            viewport.scrollTo({
                top: viewport.scrollHeight,
                behavior,
            })
        },
    }
}
