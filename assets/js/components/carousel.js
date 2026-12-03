import { observeElementResize } from '../core/dom.js'
import { observeListMutations } from '../core/search.js'

export function uiCarousel(config = {}) {
    let destroyed = false
    let cleanupResize = () => {}
    let cleanupMutation = () => {}
    let onVisibilityChange = null

    return {
        orientation: config.orientation === 'vertical' ? 'vertical' : 'horizontal',
        loop: Boolean(config.loop),
        autoplay: Boolean(config.autoplay),
        interval: Number(config.interval ?? 5000),
        index: 0,
        count: 0,
        canPrev: false,
        canNext: false,
        _timer: null,
        _scrollFrame: null,
        _lockUntil: 0,

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                this.sync()
                const viewport = this.$refs.viewport
                if (viewport) {
                    cleanupResize = observeElementResize(viewport, () => {
                        if (!destroyed) this.sync()
                    })
                    cleanupMutation = observeListMutations(viewport, () => {
                        if (!destroyed) this.sync()
                    })
                }
                if (typeof document !== 'undefined' && this.autoplay) {
                    onVisibilityChange = () => {
                        if (document.visibilityState === 'hidden') {
                            this.stopAutoplay()
                        } else if (!destroyed && this.autoplay) {
                            this.startAutoplay()
                        }
                    }
                    document.addEventListener('visibilitychange', onVisibilityChange)
                }
                if (this.autoplay) {
                    this.startAutoplay()
                }
            })
        },

        destroy() {
            destroyed = true
            this.stopAutoplay()
            if (this._scrollFrame) cancelAnimationFrame(this._scrollFrame)
            cleanupResize()
            cleanupMutation()
            if (typeof document !== 'undefined' && onVisibilityChange) {
                document.removeEventListener('visibilitychange', onVisibilityChange)
                onVisibilityChange = null
            }
        },

        _slides() {
            const viewport = this.$refs.viewport
            if (!viewport) return []
            return Array.from(viewport.querySelectorAll('[data-slot="carousel-item"]')).filter(
                (el) => el.closest('[data-slot="carousel"]') === this.$root,
            )
        },

        _slideOffset(viewport, slide, vpRect = viewport.getBoundingClientRect()) {
            const slideRect = slide.getBoundingClientRect()
            if (this.orientation === 'vertical') {
                return slideRect.top - vpRect.top + viewport.scrollTop
            }
            return slideRect.left - vpRect.left + viewport.scrollLeft
        },

        sync() {
            const slides = this._slides()
            this.count = slides.length
            const viewport = this.$refs.viewport
            if (!viewport || this.count === 0) {
                this.index = 0
                this.canPrev = false
                this.canNext = false
                return
            }

            if (Date.now() < this._lockUntil) {
                this.index = Math.min(this.index, this.count - 1)
                this.canPrev = this.loop ? this.count > 1 : this.index > 0
                this.canNext = this.loop ? this.count > 1 : this.index < this.count - 1
                return
            }

            const pos = this.orientation === 'vertical' ? viewport.scrollTop : viewport.scrollLeft
            const vpRect = viewport.getBoundingClientRect()
            let closest = 0
            let bestDist = Infinity
            slides.forEach((slide, i) => {
                const offset = this._slideOffset(viewport, slide, vpRect)
                const dist = Math.abs(offset - pos)
                if (dist < bestDist) {
                    bestDist = dist
                    closest = i
                }
            })

            this.index = closest
            this.canPrev = this.loop ? this.count > 1 : this.index > 0
            this.canNext = this.loop ? this.count > 1 : this.index < this.count - 1
        },

        onScroll() {
            if (this._scrollFrame) cancelAnimationFrame(this._scrollFrame)
            this._scrollFrame = requestAnimationFrame(() => {
                if (!destroyed) this.sync()
            })
        },

        goTo(targetIndex) {
            const slides = this._slides()
            const viewport = this.$refs.viewport
            if (!viewport || slides.length === 0) return

            let nextIndex = targetIndex
            if (this.loop) {
                nextIndex = ((targetIndex % slides.length) + slides.length) % slides.length
            } else {
                nextIndex = Math.max(0, Math.min(slides.length - 1, targetIndex))
            }

            const slide = slides[nextIndex]
            if (!slide) return

            const offset = this._slideOffset(viewport, slide)

            this._lockUntil = Date.now() + 450
            viewport.scrollTo({
                [this.orientation === 'vertical' ? 'top' : 'left']: offset,
                behavior: 'smooth',
            })
            this.index = nextIndex
            this.canPrev = this.loop ? slides.length > 1 : nextIndex > 0
            this.canNext = this.loop ? slides.length > 1 : nextIndex < slides.length - 1
            this.$dispatch('slide-change', { index: nextIndex })
        },

        next() {
            this.goTo(this.index + 1)
        },

        prev() {
            this.goTo(this.index - 1)
        },

        onKeydown(event) {
            const target = event.target
            if (
                target instanceof HTMLElement &&
                (target.isContentEditable ||
                    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
            ) {
                return
            }
            const prevKey = this.orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft'
            const nextKey = this.orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight'
            if (event.key === prevKey) {
                event.preventDefault()
                this.prev()
            } else if (event.key === nextKey) {
                event.preventDefault()
                this.next()
            }
        },

        startAutoplay() {
            this.stopAutoplay()
            if (destroyed || !this.autoplay || this.interval < 500) return
            this._timer = setInterval(() => {
                if (destroyed) {
                    this.stopAutoplay()
                    return
                }
                if (this.canNext) {
                    this.next()
                } else if (this.loop) {
                    this.goTo(0)
                }
            }, this.interval)
        },

        stopAutoplay() {
            if (this._timer) {
                clearInterval(this._timer)
                this._timer = null
            }
        },
    }
}
