export function uiTour(config = {}) {
    return {
        open: Boolean(config.open),
        index: 0,
        steps: [],
        hasTarget: false,
        spotlightStyle: '',
        cardStyle: '',
        _root: null,
        _onReposition: null,
        _onKeydown: null,

        init() {
            this._root = this.$el
            this._collectSteps()
            this._onReposition = () => {
                if (this.open) this._position()
            }
            this._onKeydown = (event) => {
                if (!this.open) return
                if (event.key === 'Escape') {
                    event.preventDefault()
                    this.skip()
                } else if (event.key === 'ArrowRight') {
                    event.preventDefault()
                    this.next()
                } else if (event.key === 'ArrowLeft') {
                    event.preventDefault()
                    this.prev()
                }
            }
            window.addEventListener('resize', this._onReposition)
            window.addEventListener('scroll', this._onReposition, true)
            window.addEventListener('keydown', this._onKeydown)

            this.$nextTick(() => {
                if (this.open) this.start(0)
            })
        },

        destroy() {
            window.removeEventListener('resize', this._onReposition)
            window.removeEventListener('scroll', this._onReposition, true)
            window.removeEventListener('keydown', this._onKeydown)
        },

        _collectSteps() {
            if (!this._root) return
            const nodes = Array.from(this._root.querySelectorAll('[data-slot="tour-step"]'))
            this.steps = nodes.map((el) => ({
                target: el.dataset.target || '',
                title: el.dataset.title || '',
                description: el.dataset.description || el.textContent.trim(),
                placement: el.dataset.placement || 'bottom',
            }))
        },

        get current() {
            return this.steps[this.index] ?? null
        },

        get isFirst() {
            return this.index <= 0
        },

        get isLast() {
            return this.steps.length === 0 || this.index >= this.steps.length - 1
        },

        _syncTargetFlag() {
            const step = this.current
            this.hasTarget = Boolean(step?.target && document.querySelector(step.target))
        },

        start(idx = 0) {
            this._collectSteps()
            if (!this.steps.length) return
            this.index = Math.max(0, Math.min(this.steps.length - 1, Number(idx)))
            this._syncTargetFlag()
            this.open = true
            this.$nextTick(() => this._position())
        },

        next() {
            if (this.isLast) {
                this.finish()
                return
            }
            this.index += 1
            this._syncTargetFlag()
            this.$nextTick(() => this._position())
        },

        prev() {
            if (this.isFirst) return
            this.index -= 1
            this._syncTargetFlag()
            this.$nextTick(() => this._position())
        },

        skip() {
            this.open = false
            this.hasTarget = false
            this.$dispatch('tour-skip', { index: this.index })
        },

        finish() {
            this.open = false
            this.hasTarget = false
            this.$dispatch('tour-finish', { index: this.index })
        },

        _position() {
            const step = this.current
            if (!step) return
            const targetEl = step.target ? document.querySelector(step.target) : null
            if (!targetEl) {
                this.hasTarget = false
                this.spotlightStyle = ''
                this.cardStyle = ''
                return
            }
            this.hasTarget = true
            targetEl.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
            const rect = targetEl.getBoundingClientRect()
            const pad = 6
            const top = Math.max(0, rect.top - pad)
            const left = Math.max(0, rect.left - pad)
            const width = rect.width + pad * 2
            const height = rect.height + pad * 2
            this.spotlightStyle = `top:${top}px;left:${left}px;width:${width}px;height:${height}px;`

            const cardEl = this.$refs.card
            const cardWidth = cardEl?.offsetWidth || 300
            const cardHeight = cardEl?.offsetHeight || 160
            const gap = 12
            let cardTop = rect.bottom + gap
            let cardLeft = Math.min(window.innerWidth - cardWidth - 16, Math.max(16, rect.left))
            if (step.placement === 'top') {
                cardTop = Math.max(16, rect.top - cardHeight - gap)
            } else if (step.placement === 'right') {
                cardTop = Math.max(16, rect.top)
                cardLeft = Math.min(window.innerWidth - cardWidth - 16, rect.right + gap)
            } else if (step.placement === 'left') {
                cardTop = Math.max(16, rect.top)
                cardLeft = Math.max(16, rect.left - cardWidth - gap)
            }
            if (cardTop + cardHeight > window.innerHeight - 16) {
                cardTop = Math.max(16, rect.top - cardHeight - gap)
            }
            this.cardStyle = `top:${cardTop}px;left:${cardLeft}px;`
        },
    }
}
