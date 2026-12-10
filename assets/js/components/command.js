import { visibleItems } from '../core/dom.js'
import {
    clearSearchQuery,
    createDebouncedEmitter,
    createHighlightMethods,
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
    let cleanupObserver = null
    let cleanups = []
    let destroyed = false

    const highlight = createHighlightMethods({
        getContainer: (ctx) => ctx.$refs.list ?? ctx.$root,
        getItems: (_ctx, container) => visibleItems(container, ITEM_SELECTOR),
        getInput: (ctx) => ctx._searchInput(),
        itemSelector: ITEM_SELECTOR,
    })

    return {
        ...highlight,
        query: '',
        remote: Boolean(remote),
        visibleCount: 0,
        activeIndex: -1,

        init() {
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term }),
                debounce,
            )

            const startObserver = () => {
                if (destroyed || cleanupObserver) return
                const listEl = this.$refs.list ?? this.$root
                cleanupObserver = observeListMutations(listEl, () => {
                    if (!destroyed) this.filter()
                })
            }

            const stopObserver = () => {
                cleanupObserver?.()
                cleanupObserver = null
            }

            this.$nextTick(() => {
                if (destroyed) return
                const dialog = this.$root?.closest?.('dialog') ?? null
                if (dialog) {
                    const activate = () => {
                        if (destroyed || !dialog.open) return
                        this.filter()
                        startObserver()
                    }
                    const dialogRoot = dialog.closest?.('[data-slot="dialog"]')
                    const onFocusIn = () => activate()
                    const onDialogClose = () => stopObserver()
                    this.$root.addEventListener('focusin', onFocusIn)
                    dialog.addEventListener('close', onDialogClose)
                    cleanups.push(() => {
                        this.$root?.removeEventListener('focusin', onFocusIn)
                        dialog.removeEventListener('close', onDialogClose)
                    })
                    if (dialogRoot) {
                        dialogRoot.addEventListener('ui-open', activate)
                        cleanups.push(() => dialogRoot.removeEventListener('ui-open', activate))
                    }
                    if (dialog.open) activate()
                } else {
                    this.filter()
                    startObserver()
                }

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
            clearSearchQuery(this, 'query', this._searchInput())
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

        activateHighlighted() {
            const list = this.$refs.list ?? this.$root
            if (!list) return false
            const items = visibleItems(list, ITEM_SELECTOR)
            const target = items[this.activeIndex] ?? items[0]
            if (!target) return false
            target.click()
            return true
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
            destroyed = true
            emitter?.cancel()
            cleanupObserver?.()
            cleanupObserver = null
            for (const fn of cleanups) fn()
            cleanups = []
        },
    }
}
