import {
    focusElement,
    isDisabled,
    observeElementResize,
    observeListMutations,
    visibleItems,
} from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { createTypeahead, navigateItems } from '../core/keyboard.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'
import {
    clearSearchQuery,
    createDebouncedEmitter,
    createHighlightMethods,
    filterDomItems,
    isComposingEvent,
    normalizeQuery,
    setHighlightedItem,
    syncGroupsAndSeparators,
} from '../core/search.js'
import { hasScalarValue, normalizeList, syncKeys, toggleListValue } from '../core/value.js'

const OPTION_SELECTOR =
    '[data-slot="select-option"], [data-slot="combobox-option"], [data-slot="icon-select-option"]'
const GROUP_SELECTOR = '[data-slot="select-group"]'
const SEPARATOR_SELECTOR = '[data-slot="select-separator"]'
const MIN_CHIP_PROBE_WIDTH = 24
const MIN_TRUNCATED_CHIP_WIDTH = 48
const OVERFLOW_SUMMARY_LIMIT = 20

// The width probe stops at the first chip that does not fit. Changes past it only
// matter when the overflow badge can change its number of tabular digits.
function sameChipLayout(previous, next, visible) {
    if (!visible || !Array.isArray(previous) || !Array.isArray(next)) return false
    const minHidden = Math.min(previous.length, next.length) - visible - 1
    const maxHidden = Math.max(previous.length, next.length) - 1
    if (minHidden < 1 || String(minHidden).length !== String(maxHidden).length) return false
    return previous.slice(0, visible + 1).every((value, i) => value === next[i])
}

export function uiSelect({
    value = null,
    multiple = false,
    remote = false,
    debounce = 200,
    searchable = false,
    required = false,
    displayValue = '',
} = {}) {
    let destroyed = false
    let cleanupChipsResize = null
    let cleanupObserver = null
    let observedListEl = null
    let validator = null
    let emitter = null
    let lastChipsWidth = -1
    let fontsHooked = false
    const popover = uiPopover()
    const typeahead = createTypeahead()
    const highlight = createHighlightMethods({
        getContainer: (ctx) => ctx.$refs.list ?? ctx.$root,
        getItems: (_ctx, container) => visibleItems(container, OPTION_SELECTOR),
        itemSelector: OPTION_SELECTOR,
    })

    return {
        ...popover,
        ...highlight,
        value: multiple ? (Array.isArray(value) ? [...value] : []) : value,
        selectedKeys: multiple ? new Set(normalizeList(value)) : null,
        multiple: Boolean(multiple),
        remote: Boolean(remote),
        searchable: Boolean(searchable),
        required: Boolean(required),
        query: '',
        visibleCount: 0,
        activeIndex: -1,
        labels: {},
        displayValue: displayValue ?? '',
        _silentQueryReset: false,
        hasIconPreview: false,
        visibleChipCount: null,

        init() {
            popover.init.call(this)
            if (this.multiple) {
                this.$watch('value', (next) =>
                    syncKeys(this.selectedKeys, new Set(normalizeList(next))),
                )
            }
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
                        this.syncIconPreview()
                        this.updateVisibleChips()
                    })
                }
                if (this.open) startObserver()
                this.$watch('open', (isOpen) => {
                    if (destroyed) return
                    if (isOpen) {
                        this.syncLabels()
                        this.filterOptions()
                        this.syncIconPreview()
                        this.updateVisibleChips()
                        startObserver()
                    } else {
                        stopObserver()
                    }
                })
                this.$watch('query', (term) => {
                    if (!destroyed) this.onQueryChange(term)
                })
                this.$watch('value', (next, previous) => {
                    if (destroyed) return
                    this.displayValue = ''
                    const labelsChanged = this.syncLabels()
                    this.syncIconPreview()
                    this._syncChipsObserver()
                    if (labelsChanged || !sameChipLayout(previous, next, this.visibleChipCount)) {
                        this.$nextTick(() => this.updateVisibleChips())
                    }
                })
                this.syncIconPreview()
                this.updateVisibleChips()
                this._syncChipsObserver()
            })
        },

        isSelected(candidate) {
            const key = String(candidate)
            if (this.multiple) return this.selectedKeys.has(key)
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
            if (!container) return false
            const labels = this.labels
            let changed = false
            for (const option of container.querySelectorAll(OPTION_SELECTOR)) {
                const val = option.dataset.value
                if (val === undefined) continue
                const text = (option.dataset.label || option.textContent || '').trim()
                if (text && labels[val] !== text) {
                    labels[val] = text
                    changed = true
                }
            }
            return changed
        },

        onQueryChange(term) {
            if (this._silentQueryReset) {
                this._silentQueryReset = false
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
            this.visibleCount = filterDomItems(container, OPTION_SELECTOR, this.query, {
                remote: this.remote,
            })

            syncGroupsAndSeparators(container, {
                itemSelector: OPTION_SELECTOR,
                groupSelector: GROUP_SELECTOR,
                separatorSelector: SEPARATOR_SELECTOR,
            })

            this.syncHighlight({ preferSelected: !needle })
        },

        activateHighlighted() {
            const container = this.$refs.list ?? this.$root
            if (!container) return false
            const items = visibleItems(container, OPTION_SELECTOR)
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
            const items = visibleItems(container, OPTION_SELECTOR)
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

        comboboxPlaceholder(placeholder) {
            if (this.selectedValues().length === 0) return placeholder
            return this.multiple ? '' : this.summary(placeholder)
        },

        _syncChipsObserver() {
            if (destroyed || !this.multiple || !this.$refs.chips) {
                cleanupChipsResize?.()
                cleanupChipsResize = null
                return
            }
            const needsObserver = this.selectedValues().length > 1
            if (needsObserver && !cleanupChipsResize) {
                cleanupChipsResize = observeElementResize(this.$refs.chips, () => {
                    if (destroyed || !this.$refs.chips) return
                    const width = Math.round(this.$refs.chips.clientWidth)
                    if (width === lastChipsWidth) return
                    lastChipsWidth = width
                    this.updateVisibleChips()
                })
                if (!fontsHooked) {
                    fontsHooked = true
                    document.fonts?.ready?.then(() => {
                        if (!destroyed && this.multiple && this.selectedValues().length > 1) {
                            this.updateVisibleChips()
                        }
                    })
                }
            } else if (!needsObserver && cleanupChipsResize) {
                cleanupChipsResize()
                cleanupChipsResize = null
                lastChipsWidth = -1
            }
        },

        visibleSelectedValues() {
            if (!this.multiple) return []
            const selected = this.selectedValues()
            if (selected.length <= 1) return selected
            if (this.visibleChipCount === null) {
                return this.$refs.chips ? selected.slice(0, 1) : selected
            }
            return selected.slice(0, Math.min(this.visibleChipCount, selected.length))
        },

        get hiddenSelectedCount() {
            if (!this.multiple) return 0
            const total = this.selectedValues().length
            if (total <= 1) return 0
            const visible =
                this.visibleChipCount === null
                    ? this.$refs.chips
                        ? 1
                        : total
                    : Math.min(this.visibleChipCount, total)
            return Math.max(0, total - visible)
        },

        overflowSummary(separator = ', ') {
            const hiddenCount = this.hiddenSelectedCount
            if (hiddenCount <= 0) return ''
            const selected = this.selectedValues()
            const start = selected.length - hiddenCount
            const preview = selected
                .slice(start, start + OVERFLOW_SUMMARY_LIMIT)
                .map((item) => this.labelFor(item))
                .join(separator)
            return hiddenCount > OVERFLOW_SUMMARY_LIMIT ? `${preview}${separator}…` : preview
        },

        updateVisibleChips() {
            if (destroyed || !this.multiple) return
            const chipsEl = this.$refs.chips
            if (!chipsEl?.isConnected) return

            const selected = this.selectedValues()
            const total = selected.length
            if (total <= 1) {
                this.visibleChipCount = total
                return
            }

            const containerWidth = chipsEl.clientWidth
            lastChipsWidth = Math.round(containerWidth)
            if (containerWidth <= 0) {
                this.visibleChipCount = 1
                return
            }

            const chipsStyle = getComputedStyle(chipsEl)
            const gap = Number.parseFloat(chipsStyle.columnGap || chipsStyle.gap) || 4
            const searchEl = this.$refs.search
            const minInputWidth = searchEl
                ? Number.parseFloat(getComputedStyle(searchEl).minWidth) || 40
                : 0
            const inputReserve = minInputWidth > 0 ? gap + minInputWidth : 0

            const maxCandidates = Math.min(
                total,
                Math.max(2, Math.ceil(containerWidth / MIN_CHIP_PROBE_WIDTH) + 1),
            )

            const hasRemoveButton = Boolean(
                chipsEl
                    .querySelector('template')
                    ?.content?.querySelector('[data-slot="combobox-chip-remove"]') ??
                chipsEl.querySelector('[data-slot="combobox-chip-remove"]'),
            )

            const probe = document.createElement('div')
            probe.setAttribute('aria-hidden', 'true')
            probe.style.cssText =
                'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;display:flex;flex-wrap:nowrap;width:max-content;max-width:none;'

            const chipNodes = []
            for (let i = 0; i < maxCandidates; i += 1) {
                const chip = document.createElement('span')
                chip.setAttribute('data-slot', 'combobox-chip')
                chip.style.maxWidth = 'none'
                chip.style.flexShrink = '0'
                const text = document.createElement('span')
                text.textContent = this.labelFor(selected[i])
                chip.appendChild(text)
                if (hasRemoveButton) {
                    const btn = document.createElement('button')
                    btn.type = 'button'
                    btn.setAttribute('data-slot', 'combobox-chip-remove')
                    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
                    btn.appendChild(svg)
                    chip.appendChild(btn)
                }
                probe.appendChild(chip)
                chipNodes.push(chip)
            }

            const maxDigits = String(total).length
            const badgeNodes = []
            for (let digits = 1; digits <= maxDigits; digits += 1) {
                const badge = document.createElement('span')
                badge.setAttribute('data-slot', 'combobox-chip-overflow')
                badge.textContent = `+${'9'.repeat(digits)}`
                probe.appendChild(badge)
                badgeNodes.push(badge)
            }

            chipsEl.appendChild(probe)
            const chipWidths = chipNodes.map((node) => node.getBoundingClientRect().width)
            const badgeWidthsByDigits = badgeNodes.map((node) => node.getBoundingClientRect().width)
            probe.remove()

            const badgeWidthFor = (hiddenCount) => {
                const digits = String(hiddenCount).length
                return badgeWidthsByDigits[Math.min(digits, badgeWidthsByDigits.length) - 1] ?? 0
            }

            if (maxCandidates === total) {
                let totalChipsWidth = 0
                for (let i = 0; i < total; i += 1) {
                    totalChipsWidth += chipWidths[i] + (i > 0 ? gap : 0)
                }
                if (totalChipsWidth + inputReserve <= containerWidth + 0.5) {
                    this.visibleChipCount = total
                    return
                }
            }

            let best = 0
            let accumulated = 0
            const maxWithOverflow = Math.min(maxCandidates, total - 1)
            for (let i = 0; i < maxWithOverflow; i += 1) {
                accumulated += chipWidths[i] + (i > 0 ? gap : 0)
                const count = i + 1
                const hidden = total - count
                const needed = accumulated + gap + badgeWidthFor(hidden) + inputReserve
                if (needed <= containerWidth + 0.5) {
                    best = count
                } else {
                    break
                }
            }

            if (best > 0) {
                this.visibleChipCount = best
                return
            }

            const remainingForFirst = containerWidth - badgeWidthFor(total - 1) - gap - inputReserve
            this.visibleChipCount = remainingForFirst >= MIN_TRUNCATED_CHIP_WIDTH ? 1 : 0
        },

        syncIconPreview() {
            const preview = this.$refs.iconPreview
            if (!preview) return
            const current = this.selectedValues()[0]
            if (current === undefined || current === null || current === '') {
                preview.replaceChildren()
                preview.removeAttribute('data-icon-value')
                this.hasIconPreview = false
                return
            }
            const key = String(current)
            const list = this.$refs.list ?? this.$root
            const options = Array.from(
                list?.querySelectorAll('[data-slot="icon-select-option"]') ?? [],
            )
            const match = options.find((el) => el.dataset.value === key)
            const svg = match?.querySelector('svg')
            if (svg) {
                const clone = svg.cloneNode(true)
                clone.setAttribute('data-size', 'sm')
                preview.replaceChildren(clone)
                preview.setAttribute('data-icon-value', key)
                this.hasIconPreview = true
                return
            }
            if (preview.getAttribute('data-icon-value') === key && preview.querySelector('svg')) {
                this.hasIconPreview = true
                return
            }
            preview.replaceChildren()
            preview.removeAttribute('data-icon-value')
            this.hasIconPreview = false
        },

        openPanel() {
            if (isDisabled(this.$root)) return
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                if (destroyed || !this.open) return
                if (this.searchable && this.$refs.search) {
                    focusElement(this.$refs.search)
                } else {
                    const list = this.$refs.list ?? this.$refs.panel
                    const selected = list?.querySelector(
                        '[aria-selected="true"]:not([data-disabled])',
                    )
                    const items = visibleItems(list, OPTION_SELECTOR)
                    focusElement(selected ?? items[0] ?? this.$refs.panel)
                }
            })
        },

        onToggle(event) {
            popover.onToggle.call(this, event)
            if (event.target === this.$refs.panel && event.newState === 'closed') {
                this.resetQuerySilently()
            }
        },

        hide(restoreFocus = false) {
            const isInlineInput =
                this.$refs.search && this.$refs.trigger?.contains(this.$refs.search)
            popover.hide.call(this, restoreFocus && !isInlineInput)
            if (restoreFocus && isInlineInput) {
                focusElement(this.$refs.search)
            }
            this.resetQuerySilently()
        },

        togglePanel() {
            this.open ? this.hide(true) : this.openPanel()
        },

        choose(candidate, label = null) {
            this.select(candidate, label)
            if (!this.multiple) {
                this.hide(true)
            } else {
                this.resetQuerySilently()
                if (this.searchable && this.$refs.search) {
                    focusElement(this.$refs.search)
                }
            }
        },

        removeSelected(candidate) {
            if (!this.multiple) {
                this.clear()
                return
            }
            this.select(candidate)
        },

        onTriggerKeydown(event) {
            if (isPickerTriggerKey(event)) {
                event.preventDefault()
                this.openPanel()
            }
        },

        onSearchKeydown(event) {
            if (isComposingEvent(event)) return

            if (event.key === 'Escape') {
                if (!this.open) return
                event.preventDefault()
                event.stopPropagation()
                this.hide(true)
                return
            }

            if (
                event.key === 'Backspace' &&
                this.multiple &&
                this.query === '' &&
                this.$refs.trigger?.contains(this.$refs.search)
            ) {
                const selected = this.selectedValues()
                if (selected.length > 0) {
                    event.preventDefault()
                    event.stopPropagation()
                    this.removeSelected(selected[selected.length - 1])
                }
                return
            }

            if (!this.open) {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    event.stopPropagation()
                    this.openPanel()
                }
                return
            }

            if (['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
                event.stopPropagation()
            }

            this.onListKeydown(event)
        },

        onPanelKeydown(event) {
            if (isComposingEvent(event)) return

            if (this.$refs.search && event.target === this.$refs.search) {
                return
            }

            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.hide(true)
                return
            }
            this.onListKeydown(event)
        },

        destroy() {
            destroyed = true
            cleanupChipsResize?.()
            cleanupChipsResize = null
            emitter?.cancel()
            cleanupObserver?.()
            cleanupObserver = null
            observedListEl = null
            typeahead.reset()
            validator?.destroy()
            popover.destroy.call(this)
        },
    }
}
