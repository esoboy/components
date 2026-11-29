export function uiCarousel(config = {}) {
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
                this.sync()
                if (this.autoplay) {
                    this.startAutoplay()
                }
            })
        },

        destroy() {
            this.stopAutoplay()
            if (this._scrollFrame) cancelAnimationFrame(this._scrollFrame)
        },

        _slides() {
            const viewport = this.$refs.viewport
            if (!viewport) return []
            return Array.from(viewport.querySelectorAll('[data-slot="carousel-item"]'))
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
                this.canPrev = this.loop ? this.count > 1 : this.index > 0
                this.canNext = this.loop ? this.count > 1 : this.index < this.count - 1
                return
            }

            const pos = this.orientation === 'vertical' ? viewport.scrollTop : viewport.scrollLeft
            let closest = 0
            let bestDist = Infinity
            slides.forEach((slide, i) => {
                const offset =
                    this.orientation === 'vertical'
                        ? slide.offsetTop - viewport.offsetTop
                        : slide.offsetLeft - viewport.offsetLeft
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
                this.sync()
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

            const offset =
                this.orientation === 'vertical'
                    ? slide.offsetTop - viewport.offsetTop
                    : slide.offsetLeft - viewport.offsetLeft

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
            if (!this.autoplay || this.interval < 500) return
            this._timer = setInterval(() => {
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
