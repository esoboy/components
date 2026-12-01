export function clamp(value, min, max) {
    if (max < min) return min
    return Math.min(Math.max(value, min), max)
}

export function isDisabled(element) {
    if (!element) return true
    return element.matches(':disabled, [disabled], [aria-disabled="true"], [data-disabled]')
}

export function isRtl(element) {
    return Boolean(
        element &&
        typeof getComputedStyle === 'function' &&
        getComputedStyle(element).direction === 'rtl',
    )
}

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

export function isFocusable(element) {
    if (!element || isDisabled(element)) return false
    if (element.matches('button, input, select, textarea, a[href], summary')) {
        return element.tabIndex >= 0
    }
    const attr = element.getAttribute('tabindex')
    return attr !== null && Number.parseInt(attr, 10) >= 0
}

export function resolveFocusableTarget(element, eventTarget = null) {
    if (eventTarget && element?.contains?.(eventTarget)) {
        const closest = eventTarget.closest?.(FOCUSABLE_SELECTOR)
        if (closest && element.contains(closest) && isFocusable(closest)) return closest
    }
    if (!element) return null
    if (isFocusable(element)) return element
    return element.querySelector(FOCUSABLE_SELECTOR) ?? element
}

export function focusElement(element) {
    element?.focus({ preventScroll: true })
}

export function visibleItems(container, selector) {
    if (!container) return []
    return Array.from(container.querySelectorAll(selector)).filter(
        (item) =>
            !isDisabled(item) &&
            !item.hidden &&
            !item.hasAttribute('data-hidden') &&
            item.style.display !== 'none',
    )
}

export function waitAnimations(element) {
    if (!element || typeof element.getAnimations !== 'function') {
        return Promise.resolve()
    }
    const animations = element.getAnimations()
    if (!animations.length) return Promise.resolve()
    return Promise.allSettled(animations.map((animation) => animation.finished))
}

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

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
