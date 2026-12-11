import { focusElement, isDisabled } from './dom.js'

let optionUid = 0

export function normalizeQuery(query) {
    return String(query ?? '')
        .trim()
        .toLowerCase()
}

function tokenizeQuery(query) {
    const normalized = normalizeQuery(query)
    return normalized ? normalized.split(/\s+/) : []
}

export function matchesSearch(haystack, query) {
    const tokens = tokenizeQuery(query)
    if (!tokens.length) return true
    const text = String(haystack ?? '').toLowerCase()
    return tokens.every((token) => text.includes(token))
}

export function filterDomItems(container, itemSelector, query, { remote = false } = {}) {
    if (!container) return 0
    const needle = normalizeQuery(query)
    const items = Array.from(container.querySelectorAll(itemSelector))

    if (remote || !needle) {
        for (const item of items) item.removeAttribute('data-hidden')
        return items.length
    }

    let count = 0
    for (const item of items) {
        const hay = [
            item.dataset.label ?? '',
            item.dataset.keywords ?? '',
            item.dataset.value ?? '',
            item.textContent ?? '',
        ].join(' ')
        const matched = matchesSearch(hay, query)
        item.toggleAttribute('data-hidden', !matched)
        if (matched) count += 1
    }
    return count
}

export function isComposingEvent(event) {
    return Boolean(event?.isComposing || event?.keyCode === 229)
}

export function clearSearchQuery(ctx, prop = 'query', input = null) {
    ctx[prop] = ''
    const target = input ?? ctx.$refs?.search
    if (target) focusElement(target)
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

function ensureOptionId(element, prefix = 'ui-opt') {
    if (!element) return ''
    if (!element.id) {
        optionUid += 1
        element.id = `${prefix}-${optionUid}`
    }
    return element.id
}

export function setHighlightedItem(
    container,
    items,
    index,
    inputEl = null,
    { extraAttr = null } = {},
) {
    if (container) {
        for (const prev of container.querySelectorAll('[data-highlighted]')) {
            prev.removeAttribute('data-highlighted')
        }
        if (extraAttr) {
            for (const prev of container.querySelectorAll(`[${extraAttr}]`)) {
                prev.removeAttribute(extraAttr)
            }
        }
    }

    if (!items.length || index < 0 || index >= items.length) {
        container?.removeAttribute('data-has-highlight')
        inputEl?.removeAttribute('aria-activedescendant')
        return -1
    }

    const target = items[index]
    target.setAttribute('data-highlighted', '')
    if (extraAttr) target.setAttribute(extraAttr, '')
    container?.setAttribute('data-has-highlight', '')
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    if (inputEl) {
        inputEl.setAttribute('aria-activedescendant', ensureOptionId(target))
    }
    return index
}

function nextHighlightIndex(currentIndex, length, delta) {
    if (!length) return -1
    if (currentIndex < 0) return delta > 0 ? 0 : length - 1
    return (currentIndex + delta + length) % length
}

export function createHighlightMethods({
    getContainer,
    getItems,
    getInput = (ctx) => ctx.$refs?.search ?? null,
    itemSelector,
    extraAttr = null,
} = {}) {
    const opts = extraAttr ? { extraAttr } : undefined

    return {
        syncHighlight({ preferSelected = false } = {}) {
            const container = getContainer(this)
            if (!container) return
            const items = getItems(this, container)
            const input = getInput(this)
            if (!items.length) {
                this.activeIndex = setHighlightedItem(container, [], -1, input, opts)
                return
            }

            let targetIndex = 0
            if (preferSelected) {
                const selectedIdx = items.findIndex(
                    (item) => item.getAttribute('aria-selected') === 'true',
                )
                targetIndex = selectedIdx >= 0 ? selectedIdx : 0
            } else if (
                this.activeIndex >= 0 &&
                this.activeIndex < items.length &&
                items[this.activeIndex].hasAttribute('data-highlighted')
            ) {
                targetIndex = this.activeIndex
            }

            this.activeIndex = setHighlightedItem(container, items, targetIndex, input, opts)
        },

        moveHighlight(delta) {
            const container = getContainer(this)
            if (!container) return
            const items = getItems(this, container)
            const input = getInput(this)
            const next = nextHighlightIndex(this.activeIndex, items.length, delta)
            this.activeIndex = setHighlightedItem(container, items, next, input, opts)
        },

        onListPointerMove(event) {
            const item = event.target?.closest?.(itemSelector)
            if (
                !item ||
                isDisabled(item) ||
                item.hasAttribute('data-hidden') ||
                item.hasAttribute('data-highlighted')
            ) {
                return
            }
            const container = getContainer(this)
            if (!container) return
            const items = getItems(this, container)
            const idx = items.indexOf(item)
            if (idx >= 0 && idx !== this.activeIndex) {
                this.activeIndex = setHighlightedItem(container, items, idx, getInput(this), opts)
            }
        },
    }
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
