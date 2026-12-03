import { focusElement } from '../core/dom.js'

function safeQueryTarget(selector) {
    if (!selector) return null
    try {
        return document.querySelector(selector)
    } catch {
        return null
    }
}

export function uiTour(config = {}) {
    let destroyed = false
    let returnFocusEl = null
    let started = false
    let listenersBound = false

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
                if (!destroyed && this.open) this._position({ scroll: false })
            }
            this._onKeydown = (event) => {
                if (destroyed || !this.open) return
                const target = event.target
                const inEditable =
                    target?.matches?.('input, textarea, select') ||
                    Boolean(target?.isContentEditable)
                if (event.key === 'Escape') {
                    event.preventDefault()
                    this.skip()
                } else if (!inEditable && event.key === 'ArrowRight') {
                    event.preventDefault()
                    this.next()
                } else if (!inEditable && event.key === 'ArrowLeft') {
                    event.preventDefault()
                    this.prev()
                }
            }
            this.$watch('open', (next) => {
                if (destroyed) return
                if (next) {
                    this._bindWindowListeners()
                    if (!started) this.start(this.index)
                } else {
                    this._unbindWindowListeners()
                    if (started) {
                        started = false
                        this.hasTarget = false
                        this.spotlightStyle = ''
                        this.cardStyle = ''
                        this._restoreFocus()
                    }
                }
            })

            this.$nextTick(() => {
                if (!destroyed && this.open && !started) this.start(0)
            })
        },

        _bindWindowListeners() {
            if (listenersBound || typeof window === 'undefined') return
            listenersBound = true
            window.addEventListener('resize', this._onReposition, { passive: true })
            window.addEventListener('scroll', this._onReposition, { capture: true, passive: true })
            window.addEventListener('keydown', this._onKeydown)
        },

        _unbindWindowListeners() {
            if (!listenersBound || typeof window === 'undefined') return
            listenersBound = false
            window.removeEventListener('resize', this._onReposition)
            window.removeEventListener('scroll', this._onReposition, true)
            window.removeEventListener('keydown', this._onKeydown)
        },

        destroy() {
            destroyed = true
            this._unbindWindowListeners()
            returnFocusEl = null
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
            this.hasTarget = Boolean(safeQueryTarget(step?.target))
        },

        _restoreFocus() {
            if (returnFocusEl?.isConnected) {
                focusElement(returnFocusEl)
            }
            returnFocusEl = null
        },

        start(idx = 0) {
            this._collectSteps()
            if (!this.steps.length) {
                started = false
                this.open = false
                return
            }
            if (!started && document.activeElement instanceof HTMLElement) {
                returnFocusEl = document.activeElement
            }
            const parsed = Number(idx)
            this.index = Math.max(
                0,
                Math.min(this.steps.length - 1, Number.isFinite(parsed) ? parsed : 0),
            )
            this._syncTargetFlag()
            started = true
            this._bindWindowListeners()
            this.open = true
            this.$nextTick(() => {
                if (!destroyed && this.open) this._position({ scroll: true })
            })
        },

        next() {
            if (this.isLast) {
                this.finish()
                return
            }
            this.index += 1
            this._syncTargetFlag()
            this.$nextTick(() => {
                if (!destroyed && this.open) this._position({ scroll: true })
            })
        },

        prev() {
            if (this.isFirst) return
            this.index -= 1
            this._syncTargetFlag()
            this.$nextTick(() => {
                if (!destroyed && this.open) this._position({ scroll: true })
            })
        },

        skip() {
            started = false
            this._unbindWindowListeners()
            this.open = false
            this.hasTarget = false
            this.spotlightStyle = ''
            this.cardStyle = ''
            this._restoreFocus()
            this.$dispatch('tour-skip', { index: this.index })
        },

        finish() {
            started = false
            this._unbindWindowListeners()
            this.open = false
            this.hasTarget = false
            this.spotlightStyle = ''
            this.cardStyle = ''
            this._restoreFocus()
            this.$dispatch('tour-finish', { index: this.index })
        },

        _position({ scroll = false } = {}) {
            const step = this.current
            if (!step) return
            const targetEl = safeQueryTarget(step.target)
            if (!targetEl) {
                this.hasTarget = false
                this.spotlightStyle = ''
                this.cardStyle = ''
                return
            }
            this.hasTarget = true
            if (scroll) {
                targetEl.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
            }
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
