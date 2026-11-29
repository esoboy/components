export function clamp(value, min, max) {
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
