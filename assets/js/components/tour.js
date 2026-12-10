import { clamp, focusElement, hasOpenTopLayer, isEditableTarget, isRtl } from '../core/dom.js'
import { isComposingEvent } from '../core/search.js'

function safeQueryTarget(selector) {
    if (!selector) return null
    try {
        return document.querySelector(selector)
    } catch {
        return null
    }
}

function positionTourCard(
    anchor,
    card,
    viewport,
    { side = 'bottom', offset = 12, padding = 16, rtl = false },
) {
    const startX = rtl ? anchor.right - card.width : anchor.left
    const coords = (s) => {
        if (s === 'top') return { x: startX, y: anchor.top - card.height - offset }
        if (s === 'left') return { x: anchor.left - card.width - offset, y: anchor.top }
        if (s === 'right') return { x: anchor.right + offset, y: anchor.top }
        return { x: startX, y: anchor.bottom + offset }
    }
    const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }
    let resolved = side
    let pos = coords(resolved)
    const overflows =
        (resolved === 'bottom' && pos.y + card.height > viewport.height - padding) ||
        (resolved === 'top' && pos.y < padding) ||
        (resolved === 'right' && pos.x + card.width > viewport.width - padding) ||
        (resolved === 'left' && pos.x < padding)
    if (overflows && opposite[resolved]) {
        const alt = coords(opposite[resolved])
        const altFits =
            alt.x >= padding &&
            alt.x + card.width <= viewport.width - padding &&
            alt.y >= padding &&
            alt.y + card.height <= viewport.height - padding
        if (altFits) pos = alt
    }
    return {
        x: Math.round(
            clamp(pos.x, padding, Math.max(padding, viewport.width - card.width - padding)),
        ),
        y: Math.round(
            clamp(pos.y, padding, Math.max(padding, viewport.height - card.height - padding)),
        ),
    }
}

export function uiTour(config = {}) {
    let destroyed = false
    let returnFocusEl = null
    let started = false
    let listenersBound = false
    let repositionRaf = null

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
                if (destroyed || !this.open || repositionRaf !== null) return
                repositionRaf = requestAnimationFrame(() => {
                    repositionRaf = null
                    if (!destroyed && this.open) this._position({ scroll: false })
                })
            }
            this._onKeydown = (event) => {
                if (destroyed || !this.open || event.defaultPrevented || isComposingEvent(event)) {
                    return
                }
                const inEditable = isEditableTarget(event.target)
                if (event.key === 'Escape') {
                    if (hasOpenTopLayer()) return
                    event.preventDefault()
                    this.skip()
                } else if (
                    !inEditable &&
                    !event.ctrlKey &&
                    !event.metaKey &&
                    !event.altKey &&
                    !event.shiftKey &&
                    event.key === 'ArrowRight'
                ) {
                    event.preventDefault()
                    this.next()
                } else if (
                    !inEditable &&
                    !event.ctrlKey &&
                    !event.metaKey &&
                    !event.altKey &&
                    !event.shiftKey &&
                    event.key === 'ArrowLeft'
                ) {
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
            if (repositionRaf !== null) {
                cancelAnimationFrame(repositionRaf)
                repositionRaf = null
            }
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
            this._root = null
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

        _closeTour(eventName) {
            started = false
            this._unbindWindowListeners()
            this.open = false
            this.hasTarget = false
            this.spotlightStyle = ''
            this.cardStyle = ''
            this._restoreFocus()
            this.$dispatch(eventName, { index: this.index })
        },

        skip() {
            this._closeTour('tour-skip')
        },

        finish() {
            this._closeTour('tour-finish')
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
            const cardEl = this.$refs.card
            const cardWidth = cardEl?.offsetWidth || 300
            const cardHeight = cardEl?.offsetHeight || 160
            const viewport = {
                width: document.documentElement.clientWidth || window.innerWidth,
                height: document.documentElement.clientHeight || window.innerHeight,
            }
            const pad = 6
            const top = Math.max(0, rect.top - pad)
            const left = Math.max(0, rect.left - pad)
            const width = rect.width + pad * 2
            const height = rect.height + pad * 2
            const placed = positionTourCard(
                rect,
                { width: cardWidth, height: cardHeight },
                viewport,
                {
                    side: step.placement || 'bottom',
                    offset: 12,
                    padding: 16,
                    rtl: isRtl(this._root ?? document.documentElement),
                },
            )
            this.spotlightStyle = `top:${top}px;left:${left}px;width:${width}px;height:${height}px;`
            this.cardStyle = `top:${placed.y}px;left:${placed.x}px;`
        },
    }
}
