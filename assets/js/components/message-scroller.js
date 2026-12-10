import { observeElementResize } from '../core/dom.js'

export function uiMessageScroller(config = {}) {
    let destroyed = false
    let cleanupResize = () => {}
    let viewportEl = null
    let onViewportKeydown = null
    let mutationRaf = null
    let pendingAddedContent = false

    return {
        threshold: Number(config.threshold ?? 48),
        autoScroll: config.autoScroll !== false,
        atBottom: true,
        hasNew: false,
        _scrollingToBottom: false,
        _scrollTimer: null,
        _lastScrollHeight: 0,
        _observer: null,

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                const viewport = this.$refs.viewport
                if (!viewport) return
                viewportEl = viewport

                this._lastScrollHeight = viewport.scrollHeight

                if (this.autoScroll) {
                    this.scrollToBottom('instant')
                } else {
                    this.measure()
                }

                onViewportKeydown = (event) => {
                    if (['ArrowUp', 'PageUp', 'Home'].includes(event.key)) {
                        this.onUserInterrupt()
                    }
                }
                viewport.addEventListener('keydown', onViewportKeydown)

                if (typeof MutationObserver !== 'undefined') {
                    const flushMutation = () => {
                        mutationRaf = null
                        const vp = this.$refs.viewport ?? viewportEl
                        if (destroyed || !vp?.isConnected) return
                        const addedContent = pendingAddedContent
                        pendingAddedContent = false
                        const prevHeight = this._lastScrollHeight
                        const nextHeight = vp.scrollHeight
                        this._lastScrollHeight = nextHeight

                        if (this.autoScroll && (this.atBottom || this._scrollingToBottom)) {
                            this.scrollToBottom('instant')
                        } else {
                            if (nextHeight > prevHeight || addedContent) {
                                this.hasNew = true
                            }
                            this.measure()
                        }
                    }

                    this._observer = new MutationObserver((mutations) => {
                        if (destroyed) return
                        if (
                            !pendingAddedContent &&
                            mutations.some((m) =>
                                Array.from(m.addedNodes).some(
                                    (n) =>
                                        n.nodeType === 1 ||
                                        (n.nodeType === 3 && n.textContent.trim() !== ''),
                                ),
                            )
                        ) {
                            pendingAddedContent = true
                        }
                        if (mutationRaf === null) {
                            mutationRaf = requestAnimationFrame(flushMutation)
                        }
                    })
                    this._observer.observe(viewport, {
                        childList: true,
                        subtree: true,
                        characterData: true,
                    })
                }

                cleanupResize = observeElementResize(viewport, () => {
                    const vp = this.$refs.viewport ?? viewportEl
                    if (destroyed || !vp) return
                    this._lastScrollHeight = vp.scrollHeight
                    if (this.autoScroll && this.atBottom) {
                        this.scrollToBottom('instant')
                    } else {
                        this.measure()
                    }
                })
            })
        },

        destroy() {
            destroyed = true
            clearTimeout(this._scrollTimer)
            this._scrollTimer = null
            if (mutationRaf !== null) {
                cancelAnimationFrame(mutationRaf)
                mutationRaf = null
            }
            this._observer?.disconnect()
            this._observer = null
            cleanupResize()
            if (viewportEl && onViewportKeydown) {
                viewportEl.removeEventListener('keydown', onViewportKeydown)
                onViewportKeydown = null
                viewportEl = null
            }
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
            this._scrollTimer = null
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
                    this._scrollTimer = null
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
            this._scrollTimer = null
            this.hasNew = false
            this.atBottom = true

            if (behavior === 'smooth') {
                this._scrollingToBottom = true
                this._scrollTimer = setTimeout(() => {
                    if (destroyed) return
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
