import { isSafeUrl, waitAnimations } from '../core/dom.js'

const VALID_STATUSES = new Set(['classic', 'info', 'success', 'warning', 'danger'])
const VALID_VARIANTS = new Set(['default', 'soft', 'outline'])
const VALID_POSITIONS = new Set([
    'top-left',
    'top-center',
    'top-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
])
const ICON_STATUSES = new Set(['info', 'success', 'warning', 'danger'])
const DEFAULT_HEIGHT = 56
const PEEK_GAP = 12
const SCALE_STEP = 0.05
const MIN_RESUME_MS = 400
const EXIT_FALLBACK_MS = 220
const SWIPE_START_PX = 6
const SWIPE_DISMISS_PX = 80
const SWIPE_VELOCITY_THRESHOLD = 0.45

let toastSeq = 0
let toasterSeq = 0
const toasters = new Map()

function unwrapPayload(payload) {
    if (Array.isArray(payload)) {
        return payload[0] ?? {}
    }
    return payload && typeof payload === 'object' ? payload : {}
}

function prefersReducedMotion() {
    return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
}

function resolveSwipeConfig(position) {
    if (position.endsWith('-left')) return { axis: 'x', sign: -1, dir: 'left' }
    if (position.endsWith('-right')) return { axis: 'x', sign: 1, dir: 'right' }
    if (position === 'top-center') return { axis: 'y', sign: -1, dir: 'up' }
    return { axis: 'y', sign: 1, dir: 'down' }
}

function shouldAccept(meta, detail) {
    const targetName =
        typeof detail?.toaster === 'string' && detail.toaster !== '' ? detail.toaster : null
    if (targetName) {
        return meta.name === targetName
    }

    const list = Array.from(toasters.values())
    if (!list.length) return true

    const targetPosition =
        typeof detail?.position === 'string' && VALID_POSITIONS.has(detail.position)
            ? detail.position
            : null

    if (targetPosition) {
        const match = list.find((entry) => entry.position === targetPosition)
        if (match) return match.id === meta.id
    }

    const primary = list.find((entry) => !entry.name) ?? list[0]
    return primary.id === meta.id
}

export function uiToaster({
    position = 'bottom-right',
    duration = 5000,
    max = 5,
    visible = 3,
    expand = false,
    gap = 10,
    closeButton = true,
    variant = 'default',
    name = null,
    initialCommands = [],
} = {}) {
    const resolvedPosition = VALID_POSITIONS.has(position) ? position : 'bottom-right'
    const resolvedVariant = VALID_VARIANTS.has(variant) ? variant : 'default'
    const resolvedName = typeof name === 'string' && name !== '' ? name : null

    const toasterMeta = {
        id: ++toasterSeq,
        position: resolvedPosition,
        name: resolvedName,
    }
    const timers = new Map()
    const paused = new Set()
    const elements = new Map()
    const observers = new Map()
    const removalTokens = new Map()
    const layoutCache = new Map()
    const exitTimers = new Set()
    const rafIds = new Set()
    let lastToasterHeight = 0
    let drag = null
    let lastPointerType = null
    let rootEl = null
    let resizeRaf = null
    let destroyed = false
    let onVisibilityChange = null
    let onDocumentPointerDown = null
    let onToasterPointerMove = null
    let onWindowResize = null
    let globalListenersBound = false

    return {
        items: [],
        heights: {},
        position: resolvedPosition,
        defaultDuration: Math.max(0, Number(duration) || 0),
        max: Math.max(1, Number(max) || 5),
        visible: Math.max(1, Number(visible) || 3),
        alwaysExpand: Boolean(expand),
        gap: Math.max(0, Number(gap) || 0),
        defaultCloseButton: Boolean(closeButton),
        defaultVariant: resolvedVariant,
        name: resolvedName,
        hovered: false,
        focused: false,
        touchedExpand: false,

        init() {
            toasters.set(toasterMeta.id, toasterMeta)
            rootEl = this.$el

            if (rootEl) {
                onToasterPointerMove = (event) => {
                    if (destroyed) return
                    if (event?.pointerType) lastPointerType = event.pointerType
                    if (event?.pointerType === 'touch' || this.hovered) return
                    if (this.activeItems().length === 0) return
                    this.onToasterEnter(event)
                }
                rootEl.addEventListener('pointermove', onToasterPointerMove, { passive: true })
            }

            if (typeof window !== 'undefined') {
                if (Array.isArray(initialCommands) && initialCommands.length > 0) {
                    const replay = () => {
                        if (destroyed) return
                        for (const cmd of initialCommands) {
                            if (!cmd || typeof cmd.event !== 'string') continue
                            window.dispatchEvent(
                                new CustomEvent(cmd.event, { detail: cmd.detail ?? {} }),
                            )
                        }
                    }
                    if (typeof this.$nextTick === 'function') {
                        this.$nextTick(replay)
                    } else {
                        queueMicrotask(replay)
                    }
                }
            }
        },

        _bindGlobalListeners() {
            if (globalListenersBound || destroyed) return
            globalListenersBound = true

            if (typeof document !== 'undefined') {
                onVisibilityChange = () => {
                    if (destroyed) return
                    if (document.visibilityState === 'hidden') {
                        this.pauseAll()
                    } else {
                        this.resumeAll()
                    }
                }
                document.addEventListener('visibilitychange', onVisibilityChange)

                onDocumentPointerDown = (event) => {
                    if (destroyed) return
                    if (event?.pointerType) lastPointerType = event.pointerType
                    if (this.touchedExpand && !rootEl?.contains(event.target)) {
                        this.touchedExpand = false
                        this.resumeAll()
                    }
                }
                document.addEventListener('pointerdown', onDocumentPointerDown)
            }

            if (typeof window !== 'undefined') {
                onWindowResize = () => {
                    if (destroyed || resizeRaf !== null) return
                    resizeRaf = requestAnimationFrame(() => {
                        resizeRaf = null
                        if (destroyed) return
                        this.measureAll()
                    })
                }
                window.addEventListener('resize', onWindowResize, { passive: true })
            }
        },

        _unbindGlobalListeners() {
            if (!globalListenersBound) return
            globalListenersBound = false

            if (resizeRaf !== null) {
                cancelAnimationFrame(resizeRaf)
                resizeRaf = null
            }
            if (typeof document !== 'undefined') {
                if (onVisibilityChange) {
                    document.removeEventListener('visibilitychange', onVisibilityChange)
                    onVisibilityChange = null
                }
                if (onDocumentPointerDown) {
                    document.removeEventListener('pointerdown', onDocumentPointerDown)
                    onDocumentPointerDown = null
                }
            }
            if (typeof window !== 'undefined' && onWindowResize) {
                window.removeEventListener('resize', onWindowResize)
                onWindowResize = null
            }
        },

        isTop() {
            return this.position.startsWith('top')
        },

        isExpanded() {
            const activeCount = this.activeItems().length
            if (activeCount <= 1) return this.alwaysExpand
            return this.alwaysExpand || this.hovered || this.focused || this.touchedExpand
        },

        isPaused() {
            return (
                this.hovered ||
                this.focused ||
                this.touchedExpand ||
                (typeof document !== 'undefined' && document.visibilityState === 'hidden')
            )
        },

        activeItems() {
            return this.items.filter((item) => !item.closing)
        },

        stackIndex(item) {
            if (item.closing) return layoutCache.get(item.id)?.lastIndex ?? 0
            const idx = this.activeItems().findIndex((entry) => entry.id === item.id)
            return idx >= 0 ? idx : 0
        },

        isFront(item) {
            return this.stackIndex(item) === 0
        },

        isBehind(item) {
            return this.stackIndex(item) > 0
        },

        isHidden(item) {
            if (this.isExpanded()) return false
            return this.stackIndex(item) >= this.visible
        },

        hasIcon(item) {
            if (item.icon === false) return false
            return Boolean(item.loading) || ICON_STATUSES.has(item.status)
        },

        onToast(payload) {
            const data = unwrapPayload(payload)
            if (!shouldAccept(toasterMeta, data)) return null
            return this.add(data)
        },

        onDismiss(payload) {
            const id =
                typeof payload === 'string' || typeof payload === 'number'
                    ? String(payload)
                    : unwrapPayload(payload).id
            if (!id) return
            if (this.items.some((item) => item.id === id)) {
                this.dismiss(id)
            }
        },

        onClear(payload) {
            const data = unwrapPayload(payload)
            const targetName =
                typeof data.toaster === 'string' && data.toaster !== '' ? data.toaster : null
            if (targetName && this.name !== targetName) return
            this.clear()
        },

        add(payload = {}) {
            const data = unwrapPayload(payload)
            const id =
                data.id !== undefined && data.id !== null
                    ? String(data.id)
                    : `ui-toast-${++toastSeq}`
            const existingIndex = this.items.findIndex((item) => item.id === id)
            const existing = existingIndex >= 0 ? this.items[existingIndex] : null

            const loading = Boolean(data.loading)
            const rawStatus = data.status
            const status =
                typeof rawStatus === 'string' && VALID_STATUSES.has(rawStatus) ? rawStatus : null
            const rawVariant = data.variant
            const variant =
                typeof rawVariant === 'string' && VALID_VARIANTS.has(rawVariant)
                    ? rawVariant
                    : this.defaultVariant

            const duration =
                data.duration !== undefined && data.duration !== null
                    ? Math.max(0, Number(data.duration) || 0)
                    : loading
                      ? 0
                      : this.defaultDuration

            const action = data.action && typeof data.action === 'object' ? data.action : null
            const actionLabel = action?.label ?? data.actionLabel ?? null
            const actionEvent = action?.event ?? data.actionEvent ?? null
            const actionDetail = action?.detail ?? data.actionDetail ?? null
            const actionHref = action?.href ?? data.actionHref ?? null
            const actionOnClick =
                typeof action?.onClick === 'function'
                    ? action.onClick
                    : typeof data.actionOnClick === 'function'
                      ? data.actionOnClick
                      : null
            const actionDismiss = action?.dismiss ?? data.actionDismiss ?? true

            const dismissible =
                data.dismissible !== undefined ? Boolean(data.dismissible) : this.defaultCloseButton

            if (existing) {
                removalTokens.delete(id)
                const wasClosing = existing.closing
                Object.assign(existing, {
                    title: data.title ?? '',
                    description: data.description ?? '',
                    status,
                    variant,
                    duration,
                    loading,
                    icon: data.icon !== false,
                    dismissible,
                    actionLabel,
                    actionEvent,
                    actionDetail,
                    actionHref,
                    actionOnClick,
                    actionDismiss,
                    closing: false,
                    swipeOut: null,
                    swiping: false,
                })
                if (wasClosing) {
                    this.items = [existing, ...this.items.filter((item) => item.id !== id)]
                }
                this.resetTimer(existing)
                this.$nextTick?.(() => this.measureToast(id))
                return id
            }

            const item = {
                id,
                title: data.title ?? '',
                description: data.description ?? '',
                status,
                variant,
                duration,
                loading,
                icon: data.icon !== false,
                dismissible,
                actionLabel,
                actionEvent,
                actionDetail,
                actionHref,
                actionOnClick,
                actionDismiss,
                mounted: prefersReducedMotion(),
                closing: false,
                swiping: false,
                swipeOut: null,
            }

            this.items = [item, ...this.items]
            this._bindGlobalListeners()
            this.enforceMax()
            this.resetTimer(item)
            return id
        },

        enforceMax() {
            const active = this.activeItems()
            if (active.length <= this.max) return
            const overflowIds = new Set(active.slice(this.max).map((item) => item.id))
            for (const id of overflowIds) {
                this.cleanupToast(id)
            }
            this.items = this.items.filter((item) => !overflowIds.has(item.id))
        },

        registerToast(id, el) {
            if (!el) return
            const prevObserver = observers.get(id)
            if (prevObserver) prevObserver.disconnect()

            elements.set(id, el)

            const runMeasure = () => {
                this.measureToast(id)
                if (
                    !this.hovered &&
                    lastPointerType !== 'touch' &&
                    this.activeItems().length > 0 &&
                    (this.$el?.matches?.(':hover') || el.matches?.(':hover'))
                ) {
                    this.onToasterEnter()
                }
            }
            if (typeof this.$nextTick === 'function') {
                this.$nextTick(runMeasure)
            } else {
                runMeasure()
            }

            if (typeof ResizeObserver !== 'undefined') {
                const contentEl = el.querySelector('[data-slot="toast-content"]')
                const observer = new ResizeObserver(() => {
                    if (!el.isConnected) return
                    const item = this.items.find((entry) => entry.id === id)
                    if (!item || item.closing) return
                    this.measureToast(id)
                })
                if (contentEl) {
                    observer.observe(contentEl)
                } else {
                    observer.observe(el)
                }
                observers.set(id, observer)
            }

            const item = this.items.find((entry) => entry.id === id)
            if (item && !item.mounted) {
                if (prefersReducedMotion()) {
                    item.mounted = true
                } else {
                    const id1 = requestAnimationFrame(() => {
                        rafIds.delete(id1)
                        if (destroyed) return
                        const id2 = requestAnimationFrame(() => {
                            rafIds.delete(id2)
                            if (destroyed) return
                            const current = this.items.find((entry) => entry.id === id)
                            if (current && !current.closing) {
                                current.mounted = true
                            }
                        })
                        rafIds.add(id2)
                    })
                    rafIds.add(id1)
                }
            }
        },

        measureToast(id) {
            const el = elements.get(id)
            if (!el?.isConnected) return
            const prevHeight = el.style.height
            const prevTransition = el.style.transition
            el.style.transition = 'none'
            el.style.height = 'auto'
            const h = Math.ceil(el.offsetHeight)
            el.style.height = prevHeight
            void el.offsetHeight
            el.style.transition = prevTransition
            if (h > 0 && this.heights[id] !== h) {
                this.heights[id] = h
            }
        },

        measureAll() {
            const batch = []
            for (const item of this.items) {
                if (item.closing) continue
                const el = elements.get(item.id)
                if (!el?.isConnected) continue
                batch.push({
                    id: item.id,
                    el,
                    prevHeight: el.style.height,
                    prevTransition: el.style.transition,
                    measured: 0,
                })
            }
            if (!batch.length) return

            // Phase 1: disable transitions and unlock heights
            for (const entry of batch) {
                entry.el.style.transition = 'none'
                entry.el.style.height = 'auto'
            }
            // Phase 2: single batched read
            for (const entry of batch) {
                entry.measured = Math.ceil(entry.el.offsetHeight)
            }
            // Phase 3: restore inline heights and flush layout once
            for (const entry of batch) {
                entry.el.style.height = entry.prevHeight
            }
            void (rootEl ?? batch[0].el).offsetHeight
            // Phase 4: restore transitions and update reactive heights
            for (const entry of batch) {
                entry.el.style.transition = entry.prevTransition
                if (entry.measured > 0 && this.heights[entry.id] !== entry.measured) {
                    this.heights[entry.id] = entry.measured
                }
            }
        },

        computeOffset(active, index) {
            let offset = 0
            for (let i = 0; i < index; i++) {
                const prev = active[i]
                if (!prev) break
                offset += (this.heights[prev.id] || DEFAULT_HEIGHT) + this.gap
            }
            return offset
        },

        toasterStyle() {
            const active = this.activeItems()
            const styles = [`--toast-gap:${this.gap}px`, `--toast-peek:${PEEK_GAP}px`]

            if (active.length > 0) {
                const frontHeight = this.heights[active[0].id] || 0
                if (frontHeight > 0) {
                    styles.push(`--toast-front-height:${frontHeight}px`)
                }

                let totalHeight = 0
                if (this.isExpanded()) {
                    for (const item of active) {
                        totalHeight += this.heights[item.id] || DEFAULT_HEIGHT
                    }
                    totalHeight += Math.max(0, active.length - 1) * this.gap
                } else {
                    const visibleCount = Math.min(active.length, this.visible)
                    totalHeight =
                        (frontHeight || DEFAULT_HEIGHT) + Math.max(0, visibleCount - 1) * PEEK_GAP
                }

                lastToasterHeight = totalHeight
                styles.push(`--toaster-height:${totalHeight}px`)
            } else if (this.items.length > 0 && lastToasterHeight > 0) {
                styles.push(`--toaster-height:${lastToasterHeight}px`)
            }

            return styles.join(';')
        },

        toastStyle(item) {
            const active = this.activeItems()
            const lift = this.isTop() ? 1 : -1
            const expanded = this.isExpanded()
            const cached = layoutCache.get(item.id)
            const index = item.closing
                ? (cached?.lastIndex ?? 0)
                : Math.max(
                      0,
                      active.findIndex((entry) => entry.id === item.id),
                  )

            let offset = cached?.lastOffset ?? 0
            if (!item.closing) {
                offset = this.computeOffset(active, index)
                layoutCache.set(item.id, { lastIndex: index, lastOffset: offset })
            }

            const clampedIndex = Math.min(index, this.visible)
            const y = expanded ? lift * offset : lift * clampedIndex * PEEK_GAP
            const scale = expanded ? 1 : Math.max(0.8, 1 - clampedIndex * SCALE_STEP)
            const zBase = Math.max(1, this.items.length + 1 - index)
            const z = item.closing ? Math.max(0, zBase - 1) : zBase
            const measured = this.heights[item.id]

            const parts = [`--toast-y:${y}px`, `--toast-scale:${scale}`, `--toast-z:${z}`]
            if (measured > 0) {
                parts.push(`--toast-height:${measured}px`)
            }
            return parts.join(';')
        },

        resetTimer(item) {
            this.clearTimer(item.id)
            if (item.duration <= 0) {
                timers.delete(item.id)
                return
            }
            timers.set(item.id, {
                timer: null,
                remaining: item.duration,
                startedAt: null,
            })
            this.schedule(item)
        },

        schedule(item) {
            const entry = timers.get(item.id)
            if (!entry) {
                if (item.duration <= 0) return
                timers.set(item.id, {
                    timer: null,
                    remaining: item.duration,
                    startedAt: null,
                })
            }

            const current = timers.get(item.id)
            if (!current) return
            if (current.timer) {
                clearTimeout(current.timer)
                current.timer = null
            }

            if (item.closing || item.duration <= 0 || paused.has(item.id) || this.isPaused()) {
                current.startedAt = null
                return
            }

            current.startedAt = Date.now()
            current.timer = setTimeout(() => {
                current.timer = null
                this.dismiss(item.id)
            }, current.remaining)
        },

        pause(id) {
            paused.add(id)
            this.pauseTimer(id)
        },

        resume(id) {
            paused.delete(id)
            const item = this.items.find((entry) => entry.id === id)
            if (item) this.schedule(item)
        },

        pauseTimer(id) {
            const entry = timers.get(id)
            if (!entry) return
            if (entry.timer) {
                clearTimeout(entry.timer)
                entry.timer = null
            }
            if (entry.startedAt !== null) {
                const elapsed = Date.now() - entry.startedAt
                entry.remaining = Math.max(MIN_RESUME_MS, entry.remaining - elapsed)
                entry.startedAt = null
            }
        },

        pauseAll() {
            for (const item of this.items) {
                if (!item.closing) this.pauseTimer(item.id)
            }
        },

        resumeAll() {
            if (this.isPaused()) return
            for (const item of this.items) {
                if (!item.closing) this.schedule(item)
            }
        },

        onToasterEnter(event) {
            if (event?.pointerType) lastPointerType = event.pointerType
            if (event?.pointerType === 'touch') return
            this.measureAll()
            this.hovered = true
            this.pauseAll()
        },

        onToasterLeave(event) {
            if (event?.pointerType) lastPointerType = event.pointerType
            if (event?.pointerType === 'touch') return
            this.hovered = false
            this.resumeAll()
        },

        onToasterFocusIn() {
            this.measureAll()
            this.focused = true
            this.pauseAll()
        },

        onToasterFocusOut(event) {
            if (this.$el?.contains(event?.relatedTarget)) return
            this.focused = false
            this.resumeAll()
        },

        onToasterEscape(event) {
            const focusedToast = event?.target?.closest?.('[data-slot="toast"]')
            if (focusedToast) {
                for (const [id, el] of elements.entries()) {
                    if (el === focusedToast) {
                        const target = this.items.find((entry) => entry.id === id)
                        if (target?.dismissible) {
                            this.dismiss(id)
                            return
                        }
                    }
                }
            }

            const front = this.activeItems().find((entry) => entry.dismissible)
            if (front) this.dismiss(front.id)
        },

        onToastPointerDown(item, event) {
            if (!item.dismissible || item.closing || event.button > 0) return
            if (this.isHidden(item)) return
            if (event.target?.closest?.('button, a, input, textarea, select, [data-dismiss]')) {
                return
            }

            drag = {
                id: item.id,
                pointerId: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                startTime: performance.now(),
                delta: 0,
                active: false,
                el: event.currentTarget,
            }
        },

        onToastPointerMove(item, event) {
            if (!drag || drag.id !== item.id || drag.pointerId !== event.pointerId) return
            const { axis, sign } = resolveSwipeConfig(this.position)
            const dx = event.clientX - drag.startX
            const dy = event.clientY - drag.startY
            const primary = axis === 'x' ? dx * sign : dy * sign
            const cross = axis === 'x' ? Math.abs(dy) : Math.abs(dx)

            if (!drag.active) {
                if (Math.abs(primary) < SWIPE_START_PX && cross < SWIPE_START_PX) return
                if (cross > Math.abs(primary)) {
                    drag = null
                    return
                }
                drag.active = true
                item.swiping = true
                try {
                    drag.el.setPointerCapture?.(event.pointerId)
                } catch {}
            }

            const offset = primary >= 0 ? primary : primary * 0.18
            drag.delta = primary
            const size = axis === 'x' ? drag.el.offsetWidth || 320 : drag.el.offsetHeight || 56
            const progress = Math.min(1, Math.max(0, primary) / Math.max(120, size))

            if (axis === 'x') {
                drag.el.style.setProperty('--toast-swipe-x', `${offset * sign}px`)
                drag.el.style.setProperty('--toast-swipe-y', '0px')
            } else {
                drag.el.style.setProperty('--toast-swipe-x', '0px')
                drag.el.style.setProperty('--toast-swipe-y', `${offset * sign}px`)
            }
            drag.el.style.setProperty(
                '--toast-swipe-opacity',
                String(Math.max(0.25, 1 - progress * 0.75)),
            )
        },

        onToastPointerUp(item, event) {
            this.finishSwipe(item, event, false)
        },

        onToastPointerCancel(item, event) {
            this.finishSwipe(item, event, true)
        },

        finishSwipe(item, event, cancelled) {
            if (!drag || drag.id !== item.id) return
            const { wasActive, delta, elapsed, el, pointerId } = {
                wasActive: drag.active,
                delta: drag.delta,
                elapsed: Math.max(1, performance.now() - drag.startTime),
                el: drag.el,
                pointerId: drag.pointerId,
            }
            drag = null

            try {
                if (el?.hasPointerCapture?.(pointerId)) {
                    el.releasePointerCapture(pointerId)
                }
            } catch {
                // Ignore pointer release race
            }

            if (!wasActive) {
                if (!cancelled && event?.pointerType === 'touch' && this.activeItems().length > 1) {
                    this.touchedExpand = !this.touchedExpand
                    if (this.touchedExpand) this.pauseAll()
                    else this.resumeAll()
                }
                return
            }

            const { axis, dir } = resolveSwipeConfig(this.position)
            const size = axis === 'x' ? el.offsetWidth || 320 : el.offsetHeight || 56
            const velocity = delta / elapsed
            const shouldDismiss =
                !cancelled &&
                (delta >= Math.min(SWIPE_DISMISS_PX, size * 0.35) ||
                    (delta >= 24 && velocity >= SWIPE_VELOCITY_THRESHOLD))

            item.swiping = false
            el.removeAttribute('data-swiping')
            // Commit current dragged transform with transition re-enabled before animating out/back
            void el.offsetWidth
            el.style.removeProperty('--toast-swipe-x')
            el.style.removeProperty('--toast-swipe-y')
            el.style.removeProperty('--toast-swipe-opacity')

            if (shouldDismiss) {
                this.dismiss(item.id, { swipeOut: dir })
            }
        },

        runAction(item, event) {
            event?.stopPropagation?.()
            if (typeof item.actionOnClick === 'function') {
                item.actionOnClick(item, event)
            }
            if (item.actionEvent) {
                const detail = item.actionDetail ?? { id: item.id }
                if (
                    typeof window !== 'undefined' &&
                    typeof window.Livewire?.dispatch === 'function'
                ) {
                    window.Livewire.dispatch(item.actionEvent, detail)
                } else if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent(item.actionEvent, { detail }))
                }
            }
            if (item.actionHref && typeof window !== 'undefined' && isSafeUrl(item.actionHref)) {
                window.location.assign(item.actionHref)
            }
            if (item.actionDismiss !== false) {
                this.dismiss(item.id)
            }
        },

        dismiss(id, { swipeOut = null, immediate = false } = {}) {
            const item = this.items.find((entry) => entry.id === id)
            if (!item || item.closing) return

            this.clearTimer(id)
            paused.delete(id)

            const activeBefore = this.activeItems()
            const activeIdx = activeBefore.findIndex((entry) => entry.id === id)
            if (activeIdx >= 0) {
                layoutCache.set(id, {
                    lastIndex: activeIdx,
                    lastOffset: this.computeOffset(activeBefore, activeIdx),
                })
            }

            const el = elements.get(id)
            if (immediate || !el?.isConnected) {
                this.removeNow(id)
                return
            }

            const token = (removalTokens.get(id) ?? 0) + 1
            removalTokens.set(id, token)
            item.swipeOut = swipeOut
            item.closing = true

            if (this.activeItems().length === 0) {
                this.hovered = false
                this.focused = false
                this.touchedExpand = false
            }

            let settled = false
            let fallback = null
            const finalize = () => {
                if (settled) return
                settled = true
                if (fallback !== null) {
                    clearTimeout(fallback)
                    exitTimers.delete(fallback)
                    fallback = null
                }
                if (destroyed || removalTokens.get(id) !== token) return
                this.removeNow(id)
            }

            fallback = setTimeout(finalize, EXIT_FALLBACK_MS)
            exitTimers.add(fallback)
            this.$nextTick?.(() => {
                if (destroyed) return
                waitAnimations(el).then(() => {
                    finalize()
                })
            })
        },

        removeNow(id) {
            this.cleanupToast(id)
            this.items = this.items.filter((item) => item.id !== id)
            if (this.activeItems().length === 0) {
                this.hovered = false
                this.focused = false
                this.touchedExpand = false
            }
            if (this.items.length === 0) {
                lastToasterHeight = 0
                this._unbindGlobalListeners()
            }
        },

        cleanupToast(id) {
            this.clearTimer(id)
            paused.delete(id)
            elements.delete(id)
            removalTokens.delete(id)
            layoutCache.delete(id)
            if (drag?.id === id) drag = null
            const observer = observers.get(id)
            if (observer) {
                observer.disconnect()
                observers.delete(id)
            }
            delete this.heights[id]
        },

        clear() {
            for (const entry of timers.values()) {
                if (entry?.timer) clearTimeout(entry.timer)
            }
            timers.clear()
            for (const timerId of exitTimers) {
                clearTimeout(timerId)
            }
            exitTimers.clear()
            for (const rafId of rafIds) {
                cancelAnimationFrame(rafId)
            }
            rafIds.clear()
            if (resizeRaf !== null) {
                cancelAnimationFrame(resizeRaf)
                resizeRaf = null
            }
            paused.clear()
            elements.clear()
            removalTokens.clear()
            layoutCache.clear()
            for (const observer of observers.values()) {
                observer.disconnect()
            }
            observers.clear()
            this.heights = {}
            this.items = []
            this.hovered = false
            this.focused = false
            this.touchedExpand = false
            lastToasterHeight = 0
            drag = null
            this._unbindGlobalListeners()
        },

        clearTimer(id) {
            const entry = timers.get(id)
            if (entry?.timer) {
                clearTimeout(entry.timer)
            }
            timers.delete(id)
        },

        destroy() {
            destroyed = true
            toasters.delete(toasterMeta.id)
            this._unbindGlobalListeners()
            if (rootEl && onToasterPointerMove) {
                rootEl.removeEventListener('pointermove', onToasterPointerMove)
                onToasterPointerMove = null
            }
            rootEl = null
            this.clear()
        },
    }
}
