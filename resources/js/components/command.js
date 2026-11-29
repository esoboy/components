import { focusElement, isDisabled, visibleItems } from '../core/dom.js'
import {
    createDebouncedEmitter,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    observeListMutations,
    setHighlightedItem,
    syncGroupsAndSeparators,
} from '../core/search.js'

const ITEM_SELECTOR = '[data-slot="command-item"]'

export function uiCommand({ remote = false, debounce = 200 } = {}) {
    let emitter = null
    let cleanupObserver = () => {}

    return {
        query: '',
        remote: Boolean(remote),
        visibleCount: 0,
        activeIndex: -1,

        init() {
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term }),
                debounce,
            )

            this.$nextTick(() => {
                this.filter()
                const listEl = this.$refs.list ?? this.$root
                cleanupObserver = observeListMutations(listEl, () => this.filter())

                this.$watch('query', (term) => {
                    if (this.remote) {
                        emitter?.schedule(term)
                        return
                    }
                    this.filter()
                    emitter?.flush(term)
                })
            })
        },

        _searchInput() {
            return (
                this.$refs.search ??
                this.$root.querySelector('[data-slot="command-input"], [data-slot="search-input"]')
            )
        },

        clearQuery() {
            this.query = ''
            const input = this._searchInput()
            if (input) focusElement(input)
        },

        filter() {
            const list = this.$refs.list ?? this.$root
            if (!list) return
            const needle = normalizeQuery(this.query)
            const items = Array.from(list.querySelectorAll(ITEM_SELECTOR))

            if (this.remote || !needle) {
                for (const item of items) item.removeAttribute('data-hidden')
                this.visibleCount = items.length
            } else {
                let count = 0
                for (const item of items) {
                    const hay = [
                        item.dataset.value ?? '',
                        item.dataset.keywords ?? '',
                        item.textContent ?? '',
                    ].join(' ')
                    const matched = matchesSearch(hay, this.query)
                    item.toggleAttribute('data-hidden', !matched)
                    if (matched) count += 1
                }
                this.visibleCount = count
            }

            syncGroupsAndSeparators(list, {
                itemSelector: ITEM_SELECTOR,
                groupSelector: '[data-slot="command-group"]',
                separatorSelector: '[data-slot="command-separator"]',
            })

            this.syncHighlight()
        },

        syncHighlight() {
            const list = this.$refs.list ?? this.$root
            if (!list) return
            const items = visibleItems(list, ITEM_SELECTOR)
            const input = this._searchInput()
            if (!items.length) {
                this.activeIndex = setHighlightedItem(list, [], -1, input)
                return
            }
            const nextIndex =
                this.activeIndex >= 0 &&
                this.activeIndex < items.length &&
                items[this.activeIndex].hasAttribute('data-highlighted')
                    ? this.activeIndex
                    : 0
            this.activeIndex = setHighlightedItem(list, items, nextIndex, input)
        },

        moveHighlight(delta) {
            const list = this.$refs.list ?? this.$root
            if (!list) return
            const items = visibleItems(list, ITEM_SELECTOR)
            const input = this._searchInput()
            if (!items.length) {
                this.activeIndex = setHighlightedItem(list, [], -1, input)
                return
            }
            const next =
                this.activeIndex < 0
                    ? delta > 0
                        ? 0
                        : items.length - 1
                    : (this.activeIndex + delta + items.length) % items.length
            this.activeIndex = setHighlightedItem(list, items, next, input)
        },

        activateHighlighted() {
            const list = this.$refs.list ?? this.$root
            if (!list) return false
            const items = visibleItems(list, ITEM_SELECTOR)
            const target = items[this.activeIndex] ?? items[0]
            if (!target) return false
            target.click()
            return true
        },

        onListPointerMove(event) {
            const item = event.target?.closest?.(ITEM_SELECTOR)
            if (!item || isDisabled(item) || item.hasAttribute('data-hidden')) return
            const list = this.$refs.list ?? this.$root
            if (!list) return
            const items = visibleItems(list, ITEM_SELECTOR)
            const idx = items.indexOf(item)
            if (idx >= 0 && idx !== this.activeIndex) {
                this.activeIndex = setHighlightedItem(list, items, idx, this._searchInput())
            }
        },

        onSearchKeydown(event) {
            if (isComposingEvent(event)) return

            if (
                event.key === 'Escape' &&
                this.query !== '' &&
                !this.$root.closest('dialog[open]')
            ) {
                event.preventDefault()
                event.stopPropagation()
                this.clearQuery()
                return
            }

            if (event.key === 'ArrowDown') {
                event.preventDefault()
                this.moveHighlight(1)
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                this.moveHighlight(-1)
            } else if (event.key === 'Enter') {
                event.preventDefault()
                this.activateHighlighted()
            }
        },

        onKeydown(event) {
            if (isComposingEvent(event)) return

            const input = this._searchInput()
            if (input && (event.target === input || document.activeElement === input)) {
                return
            }

            const list = this.$refs.list ?? this.$root
            const items = visibleItems(list, ITEM_SELECTOR)
            if (!items.length) return

            if (event.key === 'ArrowDown') {
                event.preventDefault()
                this.moveHighlight(1)
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                this.moveHighlight(-1)
            } else if (event.key === 'Home') {
                event.preventDefault()
                this.activeIndex = setHighlightedItem(list, items, 0, input)
            } else if (event.key === 'End') {
                event.preventDefault()
                this.activeIndex = setHighlightedItem(list, items, items.length - 1, input)
            } else if (event.key === 'Enter' && !event.target?.closest?.(ITEM_SELECTOR)) {
                event.preventDefault()
                this.activateHighlighted()
            }
        },

        destroy() {
            emitter?.cancel()
            cleanupObserver()
        },
    }
}
