import { focusElement, isDisabled, visibleItems } from './dom.js'
import { bindStepValidation } from './form.js'
import { createTypeahead, navigateItems } from './keyboard.js'
import {
    createDebouncedEmitter,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    observeListMutations,
    setHighlightedItem,
    syncGroupsAndSeparators,
} from './search.js'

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
} = {}) {
    let cleanupObserver = () => {}
    let validator = null
    let emitter = null
    const typeahead = createTypeahead()

    return {
        value: multiple ? (Array.isArray(value) ? [...value] : []) : value,
        multiple: Boolean(multiple),
        remote: Boolean(remote),
        required: Boolean(required),
        query: '',
        visibleCount: 0,
        activeIndex: -1,
        labels: {},
        displayValue: displayValue ?? '',

        init() {
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term }),
                debounce,
            )

            this.$nextTick(() => {
                this.syncLabels()
                this.filterOptions()
                validator = bindStepValidation(this.$root, {
                    required: this.required,
                    isEmpty: () => this.selectedValues().length === 0,
                    focusTarget: () => this.$refs.search ?? this.$refs.trigger,
                })
                const listEl = this.$refs.list ?? this.$root
                cleanupObserver = observeListMutations(listEl, () => {
                    this.syncLabels()
                    this.filterOptions()
                })
                this.$watch('query', (term) => this.onQueryChange(term))
                this.$watch('value', () => {
                    this.syncLabels()
                    if (this.selectedValues().length > 0) validator?.clear()
                })
            })
        },

        isSelected(candidate) {
            const key = String(candidate)
            if (this.multiple) {
                return Array.isArray(this.value) && this.value.map(String).includes(key)
            }
            return this.value !== null && this.value !== undefined && String(this.value) === key
        },

        select(candidate, label = null) {
            if (isDisabled(this.$root)) return
            const key = String(candidate)
            if (label !== null) this.labels[key] = label

            if (this.multiple) {
                const list = Array.isArray(this.value) ? [...this.value] : []
                const index = list.findIndex((item) => String(item) === key)
                if (index >= 0) list.splice(index, 1)
                else list.push(candidate)
                this.value = list
            } else {
                this.value = candidate
            }

            this.$dispatch('ui-change', { value: this.value })
        },

        clear() {
            if (isDisabled(this.$root)) return
            this.value = this.multiple ? [] : null
            this.query = ''
            this.$dispatch('ui-change', { value: this.value })
        },

        clearQuery() {
            this.query = ''
            if (this.$refs.search) focusElement(this.$refs.search)
        },

        selectedValues() {
            if (this.multiple) return Array.isArray(this.value) ? this.value : []
            return this.value !== null && this.value !== undefined && this.value !== ''
                ? [this.value]
                : []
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

        syncHighlight({ preferSelected = false } = {}) {
            const container = this.$refs.list ?? this.$root
            if (!container) return
            const items = visibleItems(container, optionSelector)
            if (!items.length) {
                this.activeIndex = setHighlightedItem(container, [], -1, this.$refs.search)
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

            this.activeIndex = setHighlightedItem(container, items, targetIndex, this.$refs.search)
        },

        moveHighlight(delta) {
            const container = this.$refs.list ?? this.$root
            if (!container) return
            const items = visibleItems(container, optionSelector)
            if (!items.length) {
                this.activeIndex = setHighlightedItem(container, [], -1, this.$refs.search)
                return
            }

            const next =
                this.activeIndex < 0
                    ? delta > 0
                        ? 0
                        : items.length - 1
                    : (this.activeIndex + delta + items.length) % items.length

            this.activeIndex = setHighlightedItem(container, items, next, this.$refs.search)
        },

        onListPointerMove(event) {
            const option = event.target?.closest?.(optionSelector)
            if (!option || isDisabled(option) || option.hasAttribute('data-hidden')) return
            const container = this.$refs.list ?? this.$root
            if (!container) return
            const items = visibleItems(container, optionSelector)
            const idx = items.indexOf(option)
            if (idx >= 0 && idx !== this.activeIndex) {
                this.activeIndex = setHighlightedItem(container, items, idx, this.$refs.search)
            }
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
            emitter?.cancel()
            cleanupObserver()
            typeahead.reset()
            validator?.destroy()
        },
    }
}
