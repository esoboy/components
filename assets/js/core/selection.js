import { isDisabled, visibleItems } from './dom.js'
import { attachStepValidation } from './form.js'
import { createTypeahead, navigateItems } from './keyboard.js'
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
} from './search.js'
import { hasScalarValue, hasValue, toggleListValue } from './value.js'

export function uiSelection({
    value = null,
    multiple = false,
    remote = false,
    debounce = 200,
    required = false,
    optionSelector = '[role="option"]',
    groupSelector = '[data-slot="select-group"]',
    separatorSelector = '[data-slot="select-separator"]',
    displayValue = '',
    onOptionsMutated = null,
} = {}) {
    let cleanupObserver = null
    let observedListEl = null
    let validator = null
    let emitter = null
    let destroyed = false
    const typeahead = createTypeahead()

    const highlight = createHighlightMethods({
        getContainer: (ctx) => ctx.$refs.list ?? ctx.$root,
        getItems: (_ctx, container) => visibleItems(container, optionSelector),
        itemSelector: optionSelector,
    })

    return {
        ...highlight,
        value: multiple ? (Array.isArray(value) ? [...value] : []) : value,
        multiple: Boolean(multiple),
        remote: Boolean(remote),
        required: Boolean(required),
        query: '',
        visibleCount: 0,
        activeIndex: -1,
        labels: {},
        displayValue: displayValue ?? '',
        _silentQueryReset: false,

        init() {
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term }),
                debounce,
            )

            this.$nextTick(() => {
                if (destroyed) return
                const isClosedPopover = this.open === false
                if (!isClosedPopover || (this.selectedValues().length > 0 && !this.displayValue)) {
                    this.syncLabels()
                }
                if (!isClosedPopover) {
                    this.filterOptions()
                }
                validator = attachStepValidation(this, {
                    required: this.required,
                    isEmpty: () => this.selectedValues().length === 0,
                    focusTarget: () => this.$refs.search ?? this.$refs.trigger,
                })
                const stopObserver = () => {
                    cleanupObserver?.()
                    cleanupObserver = null
                    observedListEl = null
                }
                const startObserver = () => {
                    if (destroyed) return
                    const listEl = this.$refs.list ?? this.$root
                    if (!listEl) return
                    if (cleanupObserver && observedListEl === listEl) return
                    stopObserver()
                    observedListEl = listEl
                    cleanupObserver = observeListMutations(listEl, () => {
                        if (destroyed) return
                        this.syncLabels()
                        this.filterOptions()
                        onOptionsMutated?.call(this)
                    })
                }
                if (typeof this.open === 'boolean') {
                    if (this.open) startObserver()
                    this.$watch('open', (isOpen) => {
                        if (destroyed) return
                        if (isOpen) {
                            this.syncLabels()
                            this.filterOptions()
                            onOptionsMutated?.call(this)
                            startObserver()
                        } else {
                            stopObserver()
                        }
                    })
                } else {
                    startObserver()
                }
                this.$watch('query', (term) => {
                    if (!destroyed) this.onQueryChange(term)
                })
                this.$watch('value', () => {
                    if (destroyed) return
                    this.displayValue = ''
                    this.syncLabels()
                })
            })
        },

        isSelected(candidate) {
            const key = String(candidate)
            if (this.multiple) {
                return hasValue(this.value, key)
            }
            return hasScalarValue(this.value) && String(this.value) === key
        },

        select(candidate, label = null) {
            if (isDisabled(this.$root)) return
            const key = String(candidate)
            if (label !== null) this.labels[key] = label
            this.displayValue = ''

            if (this.multiple) {
                this.value = toggleListValue(this.value, candidate)
            } else {
                this.value = candidate
            }

            this.$dispatch('change', { value: this.value })
        },

        clear() {
            if (isDisabled(this.$root)) return
            this.displayValue = ''
            this.value = this.multiple ? [] : null
            this.resetQuerySilently()
            this.$dispatch('change', { value: this.value })
        },

        clearQuery() {
            clearSearchQuery(this)
        },

        resetQuerySilently() {
            emitter?.cancel()
            if (this.query === '') return
            this._silentQueryReset = true
            this.query = ''
            if (!this.remote) {
                this.filterOptions()
            }
            this.$nextTick(() => {
                this._silentQueryReset = false
            })
        },

        selectedValues() {
            if (this.multiple) return Array.isArray(this.value) ? this.value : []
            return hasScalarValue(this.value) ? [this.value] : []
        },

        labelFor(candidate) {
            const key = String(candidate)
            return this.labels[key] ?? key
        },

        summary(placeholder = '', separator = ', ') {
            if (this.displayValue) return this.displayValue
            const items = this.selectedValues()
            if (!items.length) return placeholder
            return items.map((item) => this.labelFor(item)).join(separator)
        },

        syncLabels() {
            const container = this.$refs.list ?? this.$root
            if (!container) return
            for (const option of container.querySelectorAll(optionSelector)) {
                const val = option.dataset.value
                if (val === undefined) continue
                const text = (option.dataset.label || option.textContent || '').trim()
                if (text) this.labels[val] = text
            }
        },

        onQueryChange(term) {
            if (this._silentQueryReset) {
                this._silentQueryReset = false
                if (!this.remote) this.filterOptions()
                return
            }

            if (this.remote) {
                emitter?.schedule(term)
                return
            }

            this.filterOptions()
            emitter?.flush(term)
        },

        filterOptions() {
            const container = this.$refs.list ?? this.$root
            if (!container) return
            const needle = normalizeQuery(this.query)
            const options = Array.from(container.querySelectorAll(optionSelector))

            if (this.remote || !needle) {
                for (const option of options) option.removeAttribute('data-hidden')
                this.visibleCount = options.length
            } else {
                let count = 0
                for (const option of options) {
                    const hay = [
                        option.dataset.label ?? '',
                        option.dataset.keywords ?? '',
                        option.dataset.value ?? '',
                        option.textContent ?? '',
                    ].join(' ')
                    const matched = matchesSearch(hay, this.query)
                    option.toggleAttribute('data-hidden', !matched)
                    if (matched) count += 1
                }
                this.visibleCount = count
            }

            syncGroupsAndSeparators(container, {
                itemSelector: optionSelector,
                groupSelector,
                separatorSelector,
            })

            this.syncHighlight({ preferSelected: !needle })
        },

        activateHighlighted() {
            const container = this.$refs.list ?? this.$root
            if (!container) return false
            const items = visibleItems(container, optionSelector)
            const target = items[this.activeIndex] ?? items[0]
            if (!target) return false
            target.click()
            return true
        },

        onListKeydown(event) {
            if (isComposingEvent(event)) return

            const inSearch =
                this.$refs.search &&
                (event.target === this.$refs.search || document.activeElement === this.$refs.search)

            if (inSearch) {
                if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    this.moveHighlight(1)
                    return
                }
                if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    this.moveHighlight(-1)
                    return
                }
                if (event.key === 'Enter') {
                    event.preventDefault()
                    this.activateHighlighted()
                    return
                }
                return
            }

            const container = this.$refs.list ?? this.$root
            const items = visibleItems(container, optionSelector)
            const moved = navigateItems(event, items)
            if (moved) {
                const idx = items.indexOf(moved)
                if (idx >= 0) {
                    this.activeIndex = setHighlightedItem(container, items, idx, this.$refs.search)
                }
                return
            }
            typeahead.match(event, items)
        },

        destroy() {
            destroyed = true
            emitter?.cancel()
            cleanupObserver?.()
            cleanupObserver = null
            observedListEl = null
            typeahead.reset()
            validator?.destroy()
        },
    }
}
