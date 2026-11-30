export function clamp(value, min, max) {
    if (max < min) return min
    return Math.min(Math.max(value, min), max)
}

export function isDisabled(element) {
    if (!element) return true
    return element.matches(':disabled, [disabled], [aria-disabled="true"], [data-disabled]')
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
