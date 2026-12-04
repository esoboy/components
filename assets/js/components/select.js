import { focusElement, isDisabled, observeElementResize, visibleItems } from '../core/dom.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'
import { isComposingEvent } from '../core/search.js'
import { uiSelection } from '../core/selection.js'

const OPTION_SELECTOR =
    '[data-slot="select-option"], [data-slot="combobox-option"], [data-slot="icon-select-option"]'
const MIN_CHIP_PROBE_WIDTH = 24
const MIN_TRUNCATED_CHIP_WIDTH = 48
const OVERFLOW_SUMMARY_LIMIT = 20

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
    let lastChipsWidth = -1
    let fontsHooked = false
    const popover = uiPopover()
    const selection = uiSelection({
        value,
        multiple,
        remote,
        debounce,
        required,
        optionSelector: OPTION_SELECTOR,
        displayValue,
        onOptionsMutated() {
            this.syncIconPreview()
            this.updateVisibleChips()
        },
    })

    return {
        ...popover,
        ...selection,
        searchable: Boolean(searchable),
        hasIconPreview: false,
        visibleChipCount: null,
        _suppressFocusOpen: false,

        init() {
            popover.init.call(this)
            selection.init.call(this)
            this.$nextTick(() => {
                if (destroyed) return
                this.syncIconPreview()
                this.updateVisibleChips()
                this._syncChipsObserver()
                this.$watch('value', () => {
                    this.syncIconPreview()
                    this._syncChipsObserver()
                    this.$nextTick(() => this.updateVisibleChips())
                })
            })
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
                    if (destroyed) return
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

        onSearchFocus() {
            if (this._suppressFocusOpen || isDisabled(this.$root)) return
            if (this.$refs.trigger?.matches(':active')) return
            if (!this.open) this.openPanel()
        },

        openPanel() {
            if (isDisabled(this.$root)) return
            this._suppressFocusOpen = false
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                if (destroyed || !this.open) return
                this.syncLabels()
                this.filterOptions()
                this.syncHighlight({ preferSelected: !this.query.trim() })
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
                this._suppressFocusOpen = true
                focusElement(this.$refs.search)
                queueMicrotask(() => {
                    this._suppressFocusOpen = false
                })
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
            selection.destroy.call(this)
            popover.destroy.call(this)
        },
    }
}
