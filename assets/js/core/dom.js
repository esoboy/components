/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
    if (max < min) return min
    return Math.min(Math.max(value, min), max)
}

/**
 * @param {Element|null|undefined} element
 * @returns {boolean}
 */
export function isDisabled(element) {
    if (!element) return true
    return (
        element.matches?.(':disabled, [disabled], [aria-disabled="true"], [data-disabled]') ?? false
    )
}

/**
 * Livewire-Morph-safe disabled state resolver.
 * When Blade rendered `data-disabled` (or native disabled attrs), live DOM is authoritative
 * so Morph transitioning `disabled: true -> false` immediately unlocks the control.
 * When synthetic markup omits DOM attrs and passes `{ disabled: true }` only in JS config,
 * falls back cleanly to the initial config value.
 *
 * @param {boolean} [initialDisabled=false]
 */
export function createDisabledResolver(initialDisabled = false) {
    let hadInitialAttr = false
    let initialized = false

    return {
        /** @param {Element|null|undefined} root */
        init(root) {
            if (root && typeof root.hasAttribute === 'function') {
                initialized = true
                hadInitialAttr = isDisabled(root)
            }
        },
        /** @param {Element|null|undefined} root */
        check(root) {
            if (!root) return Boolean(initialDisabled)
            if (isDisabled(root)) return true
            if (initialized && hadInitialAttr) return false
            return Boolean(initialDisabled)
        },
    }
}

/**
 * @param {EventTarget|null|undefined} target
 * @returns {boolean}
 */
export function isEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false
    const el = /** @type {HTMLElement} */ (target)
    if (el.isContentEditable) return true
    if (el.matches?.('input, textarea, select')) return true
    return Boolean(
        el.closest?.('[contenteditable="true"], [contenteditable=""], [data-slot="editor"]'),
    )
}

/**
 * @returns {boolean}
 */
export function hasOpenTopLayer() {
    if (typeof document === 'undefined') return false
    return Boolean(document.querySelector('dialog[open], [popover]:popover-open'))
}

/**
 * @param {Element|null|undefined} element
 * @param {number} pointerId
 */
export function capturePointer(element, pointerId) {
    try {
        element?.setPointerCapture?.(pointerId)
    } catch {}
}

/**
 * @param {Element|null|undefined} element
 * @param {number} pointerId
 */
export function releasePointer(element, pointerId) {
    try {
        element?.releasePointerCapture?.(pointerId)
    } catch {}
}

/**
 * Unwrap Livewire 4 event detail payloads (which may wrap object arguments in a single-element array).
 *
 * @param {unknown} detail
 * @returns {Record<string, any>}
 */
export function unwrapPayload(detail) {
    if (Array.isArray(detail)) {
        const first = detail[0]
        return first && typeof first === 'object' ? first : {}
    }
    return detail && typeof detail === 'object' ? /** @type {Record<string, any>} */ (detail) : {}
}

/**
 * @param {Element|null|undefined} element
 * @returns {{ canStart: boolean, canEnd: boolean }}
 */
export function getScrollEdges(element, tolerance = 2) {
    if (!element) return { canStart: false, canEnd: false }
    const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth)
    if (maxScroll <= tolerance) return { canStart: false, canEnd: false }
    const left = Math.abs(element.scrollLeft)
    return {
        canStart: left > tolerance,
        canEnd: maxScroll - left > tolerance,
    }
}

/**
 * Read a numeric `data-*` attribute from a live DOM element so Livewire Morph updates
 * dynamically supersede frozen `x-data` config parameters.
 *
 * @param {Element|null|undefined} el
 * @param {string} attr
 * @param {number|null} fallback
 * @returns {number|null}
 */
export function readDomNumber(el, attr, fallback) {
    if (!el || typeof el.getAttribute !== 'function') return fallback
    const raw = el.getAttribute(attr)
    if (raw === null || raw === '') return fallback
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : fallback
}

/**
 * Read a string `data-*` attribute from a live DOM element.
 *
 * @param {Element|null|undefined} el
 * @param {string} attr
 * @param {string|null} fallback
 * @returns {string|null}
 */
export function readDomString(el, attr, fallback) {
    if (!el || typeof el.getAttribute !== 'function') return fallback
    const raw = el.getAttribute(attr)
    return raw !== null && raw !== '' ? raw : fallback
}

/**
 * Sync ARIA proxy attributes (`aria-expanded`, `aria-haspopup`, `aria-describedby`)
 * from a non-interactive `<div>` Trigger Container onto its inner focusable target.
 *
 * @param {Element|null|undefined} trigger
 * @param {boolean} isOpen
 */
export function syncTriggerAria(trigger, isOpen) {
    if (!trigger || trigger.tagName !== 'DIV' || trigger.hasAttribute('role')) return
    const target = resolveFocusableTarget(trigger)
    if (!target || target === trigger) return

    if (trigger.hasAttribute('data-aria-expanded-proxy')) {
        target.setAttribute('aria-expanded', String(Boolean(isOpen)))
    }
    const haspopup = trigger.getAttribute('data-aria-haspopup-proxy')
    if (haspopup && !target.hasAttribute('aria-haspopup')) {
        target.setAttribute('aria-haspopup', haspopup)
    }
    const describedBy = trigger.getAttribute('data-aria-describedby-proxy')
    if (describedBy) {
        const existing = (target.getAttribute('aria-describedby') ?? '')
            .split(/\s+/)
            .filter(Boolean)
        if (!existing.includes(describedBy)) {
            target.setAttribute('aria-describedby', [...existing, describedBy].join(' '))
        }
    }
}

/**
 * Observe a `<script type="application/json" x-ref="optionsData">` payload safely across
 * Livewire Morph updates without caching stale DOM node references.
 *
 * @param {() => Element|null|undefined} getNode
 * @param {(parsed: any) => void} onData
 * @returns {{ sync: () => boolean, start: () => void, stop: () => void }}
 */
export function createOptionsDataObserver(getNode, onData) {
    let lastRaw = ''
    let observer = null
    let observedNode = null
    let scheduled = false

    const sync = () => {
        const el = getNode()
        if (!el) return false
        const raw = el.textContent ?? ''
        if (!raw || raw === lastRaw) return false
        try {
            const parsed = JSON.parse(raw)
            lastRaw = raw
            onData(parsed)
            return true
        } catch {
            return false
        }
    }

    const stop = () => {
        scheduled = false
        observer?.disconnect()
        observer = null
        observedNode = null
    }

    const start = () => {
        const el = getNode()
        if (!el || typeof MutationObserver === 'undefined') return
        if (observer && observedNode === el) return
        stop()
        observedNode = el
        observer = new MutationObserver(() => {
            if (scheduled) return
            scheduled = true
            queueMicrotask(() => {
                scheduled = false
                if (observer) sync()
            })
        })
        observer.observe(el, { childList: true, characterData: true, subtree: true })
    }

    return { sync, start, stop }
}

/**
 * @param {Element|null|undefined} element
 * @returns {boolean}
 */
export function isRtl(element) {
    return Boolean(
        element &&
        typeof getComputedStyle === 'function' &&
        getComputedStyle(element).direction === 'rtl',
    )
}

/**
 * @param {Element|null|undefined} el
 * @param {() => void} callback
 * @returns {() => void}
 */
export function observeElementResize(el, callback) {
    if (!el || typeof ResizeObserver === 'undefined') return () => {}
    let disconnected = false
    const observer = new ResizeObserver(() => {
        if (!disconnected) callback()
    })
    observer.observe(el)
    return () => {
        disconnected = true
        observer.disconnect()
    }
}

const FOCUSABLE_SELECTOR =
    'button:not(:disabled), a[href], input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/**
 * @param {Element|null|undefined} element
 * @returns {boolean}
 */
function isFocusable(element) {
    if (!element || isDisabled(element)) return false
    if (element.matches('button, input, select, textarea, a[href], summary')) {
        return /** @type {HTMLElement} */ (element).tabIndex >= 0
    }
    const attr = element.getAttribute('tabindex')
    return attr !== null && Number.parseInt(attr, 10) >= 0
}

/**
 * @param {Element|null|undefined} element
 * @param {EventTarget|null} [eventTarget=null]
 * @returns {Element|null}
 */
export function resolveFocusableTarget(element, eventTarget = null) {
    if (eventTarget && element?.contains?.(/** @type {Node} */ (eventTarget))) {
        const closest = /** @type {Element} */ (eventTarget).closest?.(FOCUSABLE_SELECTOR)
        if (closest && element.contains(closest) && isFocusable(closest)) return closest
    }
    if (!element) return null
    if (isFocusable(element)) return element
    return element.querySelector(FOCUSABLE_SELECTOR) ?? element
}

/**
 * @param {Element|null|undefined} element
 */
export function focusElement(element) {
    ;/** @type {HTMLElement|null|undefined} */ (element)?.focus?.({ preventScroll: true })
}

/**
 * @param {Element|null|undefined} container
 * @param {string} selector
 * @returns {HTMLElement[]}
 */
export function visibleItems(container, selector) {
    if (!container) return []
    return /** @type {HTMLElement[]} */ (
        Array.from(container.querySelectorAll(selector)).filter(
            (item) =>
                !isDisabled(item) &&
                !(/** @type {HTMLElement} */ (item).hidden) &&
                !item.hasAttribute('data-hidden') &&
                /** @type {HTMLElement} */ (item).style.display !== 'none',
        )
    )
}

/**
 * @param {Element|null|undefined} element
 * @returns {Promise<unknown>}
 */
export function waitAnimations(element) {
    if (!element || typeof element.getAnimations !== 'function') {
        return Promise.resolve()
    }
    const animations = element.getAnimations()
    if (!animations.length) return Promise.resolve()
    return Promise.allSettled(animations.map((animation) => animation.finished))
}

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

/**
 * @param {unknown} url
 * @returns {boolean}
 */
export function isSafeUrl(url) {
    if (typeof url !== 'string') return false
    const trimmed = url.trim()
    if (!trimmed) return false
    try {
        const base =
            typeof window !== 'undefined' ? window.location.origin : 'https://example.invalid'
        const parsed = new URL(trimmed, base)
        return SAFE_URL_PROTOCOLS.has(parsed.protocol)
    } catch {
        return false
    }
}

/**
 * Observe childList mutations on a container and batch callbacks into a single microtask.
 *
 * @param {Element|null|undefined} container
 * @param {() => void} callback
 * @param {{ subtree?: boolean }} [options]
 * @returns {() => void}
 */
export function observeListMutations(container, callback, { subtree = true } = {}) {
    if (!container || typeof MutationObserver === 'undefined') {
        return () => {}
    }

    let scheduled = false
    let disconnected = false

    const observer = new MutationObserver((mutations) => {
        if (disconnected || scheduled) return
        const hasChildChange = mutations.some((m) => m.type === 'childList')
        if (!hasChildChange) return
        scheduled = true
        queueMicrotask(() => {
            scheduled = false
            if (!disconnected) callback()
        })
    })

    observer.observe(container, { childList: true, subtree })

    return () => {
        disconnected = true
        observer.disconnect()
    }
}
