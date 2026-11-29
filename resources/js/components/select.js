import { focusElement, isDisabled, visibleItems } from '../core/dom.js'
import { uiPopover } from '../core/overlay.js'
import { isComposingEvent } from '../core/search.js'
import { uiSelection } from '../core/selection.js'

const OPTION_SELECTOR =
    '[data-slot="select-option"], [data-slot="combobox-option"], [data-slot="icon-select-option"]'

export function uiSelect({
    value = null,
    multiple = false,
    remote = false,
    debounce = 200,
    searchable = false,
    required = false,
    displayValue = '',
} = {}) {
    const popover = uiPopover()
    const selection = uiSelection({
        value,
        multiple,
        remote,
        debounce,
        required,
        optionSelector: OPTION_SELECTOR,
        displayValue,
    })

    return {
        ...popover,
        ...selection,
        searchable: Boolean(searchable),
        hasIconPreview: false,
        _suppressFocusOpen: false,
        _focusTimer: null,

        init() {
            popover.init.call(this)
            selection.init.call(this)
            this.$nextTick(() => {
                this.syncIconPreview()
                this.$watch('value', () => this.syncIconPreview())
            })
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
            if (this._suppressFocusOpen) return
            if (this.$refs.trigger?.matches(':active')) return
            if (!this.open) this.openPanel()
        },

        openPanel() {
            if (isDisabled(this.$root)) return
            clearTimeout(this._focusTimer)
            this._suppressFocusOpen = false
            this.show()
            this._sync(true)
            this.$nextTick(() => {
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
                if (this.query !== '') this.query = ''
            }
        },

        hide(restoreFocus = false) {
            this._suppressFocusOpen = true
            clearTimeout(this._focusTimer)
            const isInlineInput =
                this.$refs.search && this.$refs.trigger?.contains(this.$refs.search)
            popover.hide.call(this, restoreFocus && !isInlineInput)
            if (restoreFocus && isInlineInput) {
                focusElement(this.$refs.search)
            }
            if (this.query !== '') {
                this.query = ''
            }
            this._focusTimer = setTimeout(() => {
                this._suppressFocusOpen = false
            }, 300)
        },

        togglePanel() {
            this.open ? this.hide(true) : this.openPanel()
        },

        choose(candidate, label = null) {
            this.select(candidate, label)
            if (!this.multiple) {
                this.hide(true)
            } else {
                if (this.query !== '') this.query = ''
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
            if (event.target !== event.currentTarget) return
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
                event.preventDefault()
                this.openPanel()
            }
        },

        onSearchKeydown(event) {
            if (isComposingEvent(event)) return

            if (event.key === 'Escape') {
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

            if (!this.open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                event.preventDefault()
                event.stopPropagation()
                this.openPanel()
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
            clearTimeout(this._focusTimer)
            selection.destroy.call(this)
            popover.destroy.call(this)
        },
    }
}
