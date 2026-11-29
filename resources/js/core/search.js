let optionUid = 0

export function normalizeQuery(query) {
    return String(query ?? '')
        .trim()
        .toLowerCase()
}

export function tokenizeQuery(query) {
    const normalized = normalizeQuery(query)
    return normalized ? normalized.split(/\s+/) : []
}

export function matchesSearch(haystack, query) {
    const tokens = tokenizeQuery(query)
    if (!tokens.length) return true
    const text = String(haystack ?? '').toLowerCase()
    return tokens.every((token) => text.includes(token))
}

export function isComposingEvent(event) {
    return Boolean(event?.isComposing || event?.keyCode === 229)
}

export function createDebouncedEmitter(fn, delay = 200) {
    let timer = null
    const ms = Math.max(0, Number(delay) || 0)

    return {
        schedule(...args) {
            clearTimeout(timer)
            if (ms > 0) {
                timer = setTimeout(() => {
                    timer = null
                    fn(...args)
                }, ms)
            } else {
                fn(...args)
            }
        },
        flush(...args) {
            clearTimeout(timer)
            timer = null
            fn(...args)
        },
        cancel() {
            clearTimeout(timer)
            timer = null
        },
    }
}

export function ensureOptionId(element, prefix = 'ui-opt') {
    if (!element) return ''
    if (!element.id) {
        optionUid += 1
        element.id = `${prefix}-${optionUid}`
    }
    return element.id
}

export function setHighlightedItem(container, items, index, inputEl = null) {
    if (container) {
        for (const prev of container.querySelectorAll('[data-highlighted]')) {
            prev.removeAttribute('data-highlighted')
        }
    }

    if (!items.length || index < 0 || index >= items.length) {
        inputEl?.removeAttribute('aria-activedescendant')
        return -1
    }

    const target = items[index]
    target.setAttribute('data-highlighted', '')
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    if (inputEl) {
        inputEl.setAttribute('aria-activedescendant', ensureOptionId(target))
    }
    return index
}

export function syncGroupsAndSeparators(
    container,
    {
        itemSelector,
        groupSelector = null,
        separatorSelector = null,
        emptySelector = '[data-slot="select-empty"], [data-slot="command-empty"], [data-slot="search-empty"]',
    } = {},
) {
    if (!container) return

    if (groupSelector && itemSelector) {
        const visibleItemSelector = itemSelector
            .split(',')
            .map((part) => `${part.trim()}:not([data-hidden])`)
            .join(', ')
        for (const group of container.querySelectorAll(groupSelector)) {
            const hasVisible = group.querySelector(visibleItemSelector) !== null
            group.toggleAttribute('data-hidden', !hasVisible)
        }
    }

    if (!separatorSelector) return

    const parents = new Set()
    for (const sep of container.querySelectorAll(separatorSelector)) {
        if (sep.parentElement) parents.add(sep.parentElement)
    }

    for (const parent of parents) {
        let seenVisibleContent = false
        let pendingSeparator = null

        for (const child of Array.from(parent.children)) {
            if (child.matches(separatorSelector)) {
                child.setAttribute('data-hidden', '')
                if (seenVisibleContent) {
                    pendingSeparator = child
                }
                continue
            }

            if (emptySelector && child.matches(emptySelector)) {
                continue
            }

            if (
                child.hasAttribute('data-hidden') ||
                child.hidden ||
                child.style.display === 'none'
            ) {
                continue
            }

            if (pendingSeparator) {
                pendingSeparator.removeAttribute('data-hidden')
                pendingSeparator = null
            }
            seenVisibleContent = true
        }
    }
}

export function observeListMutations(container, callback) {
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

    observer.observe(container, { childList: true, subtree: true })

    return () => {
        disconnected = true
        observer.disconnect()
    }
}
