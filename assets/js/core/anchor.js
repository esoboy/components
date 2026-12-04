import { clamp, isRtl } from './dom.js'

const VIEWPORT_PADDING = 8
const VALID_SIDES = new Set(['top', 'right', 'bottom', 'left'])
const VALID_PLACEMENTS = new Set([
    'top',
    'top-start',
    'top-end',
    'right',
    'right-start',
    'right-end',
    'bottom',
    'bottom-start',
    'bottom-end',
    'left',
    'left-start',
    'left-end',
])

function roundCoord(value) {
    return Math.round(value * 100) / 100
}

export function computeTopLayerPosition(
    refRect,
    panelSize,
    viewport,
    {
        side = 'bottom',
        align = 'center',
        offset = 6,
        padding = VIEWPORT_PADDING,
        rtl = false,
        allowFlip = true,
    } = {},
) {
    const vw = Math.max(0, viewport.width)
    const vh = Math.max(0, viewport.height)
    const fw = Math.max(0, panelSize.width)
    const fh = Math.max(0, panelSize.height)

    let resolvedSide = VALID_SIDES.has(side) ? side : 'bottom'

    if (allowFlip) {
        if (resolvedSide === 'bottom') {
            const spaceBelow = vh - refRect.bottom - padding
            const spaceAbove = refRect.top - padding
            if (spaceBelow < fh + offset && spaceAbove > spaceBelow) {
                resolvedSide = 'top'
            }
        } else if (resolvedSide === 'top') {
            const spaceAbove = refRect.top - padding
            const spaceBelow = vh - refRect.bottom - padding
            if (spaceAbove < fh + offset && spaceBelow > spaceAbove) {
                resolvedSide = 'bottom'
            }
        } else if (resolvedSide === 'right') {
            const spaceRight = vw - refRect.right - padding
            const spaceLeft = refRect.left - padding
            if (spaceRight < fw + offset && spaceLeft > spaceRight) {
                resolvedSide = 'left'
            }
        } else if (resolvedSide === 'left') {
            const spaceLeft = refRect.left - padding
            const spaceRight = vw - refRect.right - padding
            if (spaceLeft < fw + offset && spaceRight > spaceLeft) {
                resolvedSide = 'right'
            }
        }
    }

    const isVertical = resolvedSide === 'top' || resolvedSide === 'bottom'
    let x = 0
    let y = 0

    if (resolvedSide === 'top') {
        y = refRect.top - fh - offset
    } else if (resolvedSide === 'bottom') {
        y = refRect.bottom + offset
    } else if (resolvedSide === 'left') {
        x = refRect.left - fw - offset
    } else {
        x = refRect.right + offset
    }

    if (isVertical) {
        const resolvedAlign = rtl
            ? align === 'start'
                ? 'end'
                : align === 'end'
                  ? 'start'
                  : 'center'
            : align
        if (resolvedAlign === 'start') {
            x = refRect.left
        } else if (resolvedAlign === 'end') {
            x = refRect.right - fw
        } else {
            x = refRect.left + (refRect.width - fw) / 2
        }
        x = clamp(x, padding, Math.max(padding, vw - fw - padding))
        y = clamp(y, padding, Math.max(padding, vh - fh - padding))
    } else {
        if (align === 'start') {
            y = refRect.top
        } else if (align === 'end') {
            y = refRect.bottom - fh
        } else {
            y = refRect.top + (refRect.height - fh) / 2
        }
        x = clamp(x, padding, Math.max(padding, vw - fw - padding))
        y = clamp(y, padding, Math.max(padding, vh - fh - padding))
    }

    return {
        x: roundCoord(x),
        y: roundCoord(y),
        side: resolvedSide,
    }
}

export function syncAnchorWidth(anchor, panel) {
    if (!anchor?.isConnected || !panel?.isConnected) return
    const width = roundCoord(anchor.getBoundingClientRect().width)
    if (width > 0) {
        const next = `${width}px`
        if (panel.style.getPropertyValue('--anchor-width') !== next) {
            panel.style.setProperty('--anchor-width', next)
        }
    }
}

export function parseAnchorModifiers(modifiers = []) {
    const placement = modifiers.find((m) => VALID_PLACEMENTS.has(m)) ?? 'bottom'
    const [side, align = 'center'] = placement.split('-')
    let offset = 6
    const offsetIdx = modifiers.indexOf('offset')
    if (offsetIdx >= 0 && modifiers[offsetIdx + 1] !== undefined) {
        const parsed = Number.parseFloat(modifiers[offsetIdx + 1])
        if (Number.isFinite(parsed)) offset = Math.max(0, parsed)
    }
    return {
        side,
        align,
        offset,
        allowFlip: !modifiers.includes('noflip'),
        unstyled: modifiers.includes('no-style'),
    }
}

// ---------------------------------------------------------------------------
// Module-level singleton coordinator for all open anchored popovers.
// 0 open popovers => 0 global listeners, 0 ResizeObservers, 0 rAF loops.
// N open popovers => 1 capture scroll + 1 resize + 1 shared ResizeObserver,
//                    batched into 1 read-then-write rAF per frame.
// ---------------------------------------------------------------------------

const activeAnchors = new Map()
const observedCounts = new Map()
const shadowRootCounts = new Map()
let sharedResizeObserver = null
let flushRaf = null
let globalListening = false

function getViewportSize() {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null
    return {
        width: vv?.width || document.documentElement.clientWidth || window.innerWidth,
        height: vv?.height || document.documentElement.clientHeight || window.innerHeight,
    }
}

function observeTarget(el) {
    if (!el || !sharedResizeObserver) return
    const prev = observedCounts.get(el) ?? 0
    if (prev === 0) {
        sharedResizeObserver.observe(el)
    }
    observedCounts.set(el, prev + 1)
}

function unobserveTarget(el) {
    if (!el) return
    const prev = observedCounts.get(el) ?? 0
    if (prev <= 1) {
        observedCounts.delete(el)
        sharedResizeObserver?.unobserve(el)
    } else {
        observedCounts.set(el, prev - 1)
    }
}

function trackRootScroll(panel) {
    const root = panel?.getRootNode?.()
    if (!root || root === document || typeof root.addEventListener !== 'function') return null
    const prev = shadowRootCounts.get(root) ?? 0
    if (prev === 0) {
        root.addEventListener('scroll', scheduleFlush, { capture: true, passive: true })
    }
    shadowRootCounts.set(root, prev + 1)
    return root
}

function untrackRootScroll(root) {
    if (!root) return
    const prev = shadowRootCounts.get(root) ?? 0
    if (prev <= 1) {
        shadowRootCounts.delete(root)
        root.removeEventListener('scroll', scheduleFlush, true)
    } else {
        shadowRootCounts.set(root, prev - 1)
    }
}

function ensureGlobalListeners() {
    if (globalListening || typeof window === 'undefined') return
    globalListening = true
    window.addEventListener('scroll', scheduleFlush, { capture: true, passive: true })
    window.addEventListener('resize', scheduleFlush, { passive: true })
    window.visualViewport?.addEventListener('resize', scheduleFlush, { passive: true })
    window.visualViewport?.addEventListener('scroll', scheduleFlush, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
        sharedResizeObserver = new ResizeObserver(scheduleFlush)
    }
}

function teardownGlobalListeners() {
    if (flushRaf !== null) {
        cancelAnimationFrame(flushRaf)
        flushRaf = null
    }
    if (globalListening && typeof window !== 'undefined') {
        window.removeEventListener('scroll', scheduleFlush, true)
        window.removeEventListener('resize', scheduleFlush)
        window.visualViewport?.removeEventListener('resize', scheduleFlush)
        window.visualViewport?.removeEventListener('scroll', scheduleFlush)
        globalListening = false
    }
    if (sharedResizeObserver) {
        sharedResizeObserver.disconnect()
        sharedResizeObserver = null
    }
    observedCounts.clear()
    for (const root of shadowRootCounts.keys()) {
        root.removeEventListener('scroll', scheduleFlush, true)
    }
    shadowRootCounts.clear()
}

function syncEntryTargets(entry, anchor) {
    if (entry.observedAnchor !== anchor) {
        unobserveTarget(entry.observedAnchor)
        entry.observedAnchor = anchor
        observeTarget(anchor)
    }
}

function flushEntries(entries, { syncTargets = true } = {}) {
    if (!entries.length) return

    const live = []
    for (const entry of entries) {
        const { panel } = entry
        if (!panel?.isConnected) continue
        if (entry.requirePopoverOpen && !panel.matches?.(':popover-open')) continue
        const anchor = entry.getAnchor()
        if (!anchor?.isConnected) continue
        if (syncTargets) {
            syncEntryTargets(entry, anchor)
        }
        live.push({ entry, anchor, panel })
    }

    if (!live.length) return

    // Phase 1a: read anchor rects once, sync --anchor-width, and only reset left/top
    // on initial positioning or when anchor width changed (avoids double layout per scroll frame).
    const anchorRects = live.map(({ anchor }) => anchor.getBoundingClientRect())
    for (let i = 0; i < live.length; i += 1) {
        const { entry, panel } = live[i]
        const width = roundCoord(anchorRects[i].width)
        let widthChanged = false
        if (entry.syncWidth && width > 0) {
            const next = `${width}px`
            if (panel.style.getPropertyValue('--anchor-width') !== next) {
                panel.style.setProperty('--anchor-width', next)
                widthChanged = true
            }
        }
        if (entry.position && !entry.unstyled) {
            if (panel.style.position !== 'fixed') {
                panel.style.position = 'fixed'
            }
            if (!panel.style.left || widthChanged) {
                panel.style.left = '0px'
                panel.style.top = '0px'
            }
        }
    }

    // Phase 1b: batch all panel geometry reads in one layout pass, reusing anchorRects.
    const viewport = getViewportSize()
    const measurements = live.map(({ entry, panel }, i) => {
        if (!entry.position) return null
        const refRect = anchorRects[i]
        const panelRect = panel.getBoundingClientRect()
        return {
            refRect,
            panelSize: {
                width: panelRect.width || panel.offsetWidth,
                height: panelRect.height || panel.offsetHeight,
            },
            options: entry.getOptions(panel),
        }
    })

    // Phase 2: batch all geometry writes.
    for (let i = 0; i < live.length; i += 1) {
        const { entry, panel } = live[i]
        const measure = measurements[i]
        if (!measure) continue

        const result = computeTopLayerPosition(
            measure.refRect,
            measure.panelSize,
            viewport,
            measure.options,
        )

        if (!entry.unstyled) {
            panel.style.left = `${result.x}px`
            panel.style.top = `${result.y}px`
        }
        if (entry.onPositioned) {
            entry.onPositioned(result)
        }
    }
}

function scheduleFlush() {
    if (flushRaf !== null || !activeAnchors.size) return
    flushRaf = requestAnimationFrame(() => {
        flushRaf = null
        if (!activeAnchors.size) return
        flushEntries(Array.from(activeAnchors.values()))
    })
}

export function positionAnchoredElement(panel, config) {
    if (!panel?.isConnected) return
    const entry = {
        panel,
        getAnchor: config.getAnchor,
        getOptions: config.getOptions,
        syncWidth: config.syncWidth !== false,
        position: config.position !== false,
        unstyled: Boolean(config.unstyled),
        requirePopoverOpen: config.requirePopoverOpen !== false,
        onPositioned: config.onPositioned ?? null,
        observedAnchor: null,
    }
    flushEntries([entry], { syncTargets: false })
}

export function trackAnchoredElement(panel, config) {
    if (!panel) return () => {}
    untrackAnchoredElement(panel)

    ensureGlobalListeners()

    const anchor = config.getAnchor()
    const entry = {
        panel,
        getAnchor: config.getAnchor,
        getOptions: config.getOptions,
        syncWidth: config.syncWidth !== false,
        position: config.position !== false,
        unstyled: Boolean(config.unstyled),
        requirePopoverOpen: config.requirePopoverOpen !== false,
        onPositioned: config.onPositioned ?? null,
        observedAnchor: anchor?.isConnected ? anchor : null,
        observedPanel: config.position !== false ? panel : null,
        shadowRoot: trackRootScroll(panel),
    }

    activeAnchors.set(panel, entry)
    if (entry.observedAnchor) observeTarget(entry.observedAnchor)
    if (entry.observedPanel) observeTarget(entry.observedPanel)

    return () => {
        if (activeAnchors.get(panel) === entry) {
            untrackAnchoredElement(panel)
        }
    }
}

export function untrackAnchoredElement(panel) {
    const entry = activeAnchors.get(panel)
    if (!entry) return
    activeAnchors.delete(panel)
    unobserveTarget(entry.observedAnchor)
    unobserveTarget(entry.observedPanel)
    untrackRootScroll(entry.shadowRoot)
    if (!activeAnchors.size) {
        teardownGlobalListeners()
    }
}

export function getActiveAnchorCount() {
    return activeAnchors.size
}

/**
 * Register the `x-ui-anchor` Alpine plugin directive for lazy Top-Layer positioning.
 * Zero Alpine.effect() and zero DOM/observer work while the popover is closed;
 * activates automatically on `beforetoggle` (open) / `toggle` (open) and tears down
 * immediately on close or element cleanup.
 */
export function registerAnchorDirective(Alpine) {
    if (!Alpine || typeof Alpine.directive !== 'function') return

    const init = (el, { expression, modifiers }, { evaluate, cleanup }) => {
        const parsed = parseAnchorModifiers(modifiers)
        let active = false
        let destroyed = false
        let stopTracking = () => {}

        const resolveAnchor = () => {
            if (!expression) return null
            try {
                const candidate = evaluate(expression)
                return candidate && candidate.nodeType === 1 ? candidate : null
            } catch {
                return null
            }
        }

        const buildConfig = () => ({
            getAnchor: resolveAnchor,
            getOptions: (panel) => ({
                side: parsed.side,
                align: parsed.align,
                offset: parsed.offset,
                allowFlip: parsed.allowFlip,
                rtl: isRtl(panel),
            }),
            syncWidth: true,
            position: true,
            unstyled: parsed.unstyled,
            requirePopoverOpen: el.hasAttribute('popover'),
            onPositioned: (pos) => {
                if (el._x_ui_anchor) {
                    el._x_ui_anchor.x = pos.x
                    el._x_ui_anchor.y = pos.y
                    el._x_ui_anchor.side = pos.side
                }
            },
        })

        const activate = () => {
            if (destroyed || !el.isConnected) return
            if (el.hasAttribute('popover') && !el.matches?.(':popover-open')) return
            const config = buildConfig()
            if (!config.getAnchor()?.isConnected) return
            if (!el._x_ui_anchor) {
                el._x_ui_anchor = { x: 0, y: 0, side: parsed.side }
            }
            positionAnchoredElement(el, config)
            if (!active) {
                active = true
                stopTracking = trackAnchoredElement(el, config)
            }
        }

        const deactivate = () => {
            if (!active) return
            active = false
            stopTracking()
            stopTracking = () => {}
        }

        const onBeforeToggle = (event) => {
            if (event.target !== el) return
            if (event.newState === 'open') {
                queueMicrotask(() => {
                    if (!destroyed && !active && el.matches?.(':popover-open')) {
                        activate()
                    }
                })
            } else if (event.newState === 'closed') {
                deactivate()
            }
        }

        const onToggle = (event) => {
            if (event.target !== el) return
            if (event.newState === 'open') {
                if (!active) activate()
            } else if (event.newState === 'closed') {
                deactivate()
            }
        }

        el._x_ui_anchor_sync = activate
        el._x_ui_anchor_stop = deactivate

        if (el.hasAttribute('popover')) {
            el.addEventListener('beforetoggle', onBeforeToggle)
            el.addEventListener('toggle', onToggle)
            if (el.matches?.(':popover-open')) {
                activate()
            }
        } else {
            activate()
        }

        cleanup(() => {
            destroyed = true
            deactivate()
            el.removeEventListener('beforetoggle', onBeforeToggle)
            el.removeEventListener('toggle', onToggle)
            if (el._x_ui_anchor_sync === activate) delete el._x_ui_anchor_sync
            if (el._x_ui_anchor_stop === deactivate) delete el._x_ui_anchor_stop
        })
    }

    const clone = (el, { modifiers }) => {
        const parsed = parseAnchorModifiers(modifiers)
        if (!parsed.unstyled && el._x_ui_anchor) {
            el.style.position = 'fixed'
            el.style.left = `${el._x_ui_anchor.x}px`
            el.style.top = `${el._x_ui_anchor.y}px`
        }
    }

    const handler =
        typeof Alpine.skipDuringClone === 'function' ? Alpine.skipDuringClone(init, clone) : init
    Alpine.directive('ui-anchor', handler)
}
