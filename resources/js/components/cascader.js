import { focusElement, isDisabled } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'
import { uiPopover } from '../core/overlay.js'
import {
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    setHighlightedItem,
} from '../core/search.js'

const PATH_SEP = '\u001F'
const RESULT_SELECTOR = '[data-slot="cascader-result"]'

export function uiCascader(config = {}) {
    const initialVal = Array.isArray(config.value)
        ? config.value.map((v) => String(v))
        : config.value
          ? [String(config.value)]
          : []
    const overlay = uiPopover()

    return {
        ...overlay,
        nodes: config.nodes ?? {},
        value: [...initialVal],
        activePath: [...initialVal],
        changeOnSelect: Boolean(config.changeOnSelect),
        searchable: Boolean(config.searchable),
        separator: String(config.separator ?? ' / '),
        placeholder: String(config.placeholder ?? ''),
        required: Boolean(config.required),
        query: '',
        activeIndex: -1,
        _validator: null,

        init() {
            overlay.init.call(this)
            this._validator = bindStepValidation(this.$el, {
                required: this.required,
                isEmpty: () => !this.hasSelection,
                focusTarget: () => this.$refs.trigger,
            })
            this.$watch('value', (next) => {
                if (Array.isArray(next)) {
                    this.activePath = [...next.map((v) => String(v))]
                }
                if (this.hasSelection) this._validator?.clear()
            })
            this.$watch('query', () => {
                this.$nextTick(() => this.syncResultHighlight())
            })
        },

        destroy() {
            this._validator?.destroy()
            overlay.destroy.call(this)
        },

        get isSearching() {
            return this.searchable && normalizeQuery(this.query) !== ''
        },

        get searchResults() {
            if (!this.isSearching) return []
            const out = []
            for (const node of Object.values(this.nodes)) {
                if (!node) continue
                const hasChildren = (node.children ?? []).length > 0
                if (hasChildren && !this.changeOnSelect) continue
                const path = Array.isArray(node.path) ? node.path.map(String) : [String(node.value)]
                const pathDisabled = path.some((id) => Boolean(this.nodes[id]?.disabled))
                const label = Array.isArray(node.labels)
                    ? node.labels.join(this.separator)
                    : String(node.label ?? node.value)
                if (matchesSearch(label, this.query)) {
                    out.push({
                        key: path.join(PATH_SEP),
                        path,
                        label,
                        disabled: Boolean(node.disabled) || pathDisabled,
                    })
                }
            }
            return out
        },

        clearQuery() {
            this.query = ''
            if (this.$refs.search) focusElement(this.$refs.search)
        },

        syncResultHighlight() {
            const container = this.$refs.results
            if (!container || !this.isSearching) {
                this.activeIndex = -1
                this.$refs.search?.removeAttribute('aria-activedescendant')
                return
            }
            const items = Array.from(container.querySelectorAll(RESULT_SELECTOR)).filter(
                (el) => !isDisabled(el),
            )
            this.activeIndex = setHighlightedItem(
                container,
                items,
                items.length ? 0 : -1,
                this.$refs.search,
            )
        },

        moveResultHighlight(delta) {
            const container = this.$refs.results
            if (!container) return
            const items = Array.from(container.querySelectorAll(RESULT_SELECTOR)).filter(
                (el) => !isDisabled(el),
            )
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

        onResultsPointerMove(event) {
            const item = event.target?.closest?.(RESULT_SELECTOR)
            if (!item || isDisabled(item)) return
            const container = this.$refs.results
            if (!container) return
            const items = Array.from(container.querySelectorAll(RESULT_SELECTOR)).filter(
                (el) => !isDisabled(el),
            )
            const idx = items.indexOf(item)
            if (idx >= 0 && idx !== this.activeIndex) {
                this.activeIndex = setHighlightedItem(container, items, idx, this.$refs.search)
            }
        },

        onSearchKeydown(event) {
            if (isComposingEvent(event)) return
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.close(true)
                return
            }
            if (!this.isSearching) {
                if (event.key === 'Enter') event.preventDefault()
                return
            }
            if (event.key === 'ArrowDown') {
                event.preventDefault()
                this.moveResultHighlight(1)
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                this.moveResultHighlight(-1)
            } else if (event.key === 'Enter') {
                event.preventDefault()
                const container = this.$refs.results
                if (!container) return
                const items = Array.from(container.querySelectorAll(RESULT_SELECTOR)).filter(
                    (el) => !isDisabled(el),
                )
                const target = items[this.activeIndex] ?? items[0]
                target?.click()
            }
        },

        pickPath(path, disabled = false) {
            if (disabled || !Array.isArray(path)) return
            const next = path.map(String)
            this.activePath = [...next]
            this.value = [...next]
            this.$dispatch('change', { value: this.value })
            this.close(true)
        },

        isPathSelected(path) {
            if (!Array.isArray(this.value) || !Array.isArray(path)) return false
            return (
                this.value.length === path.length &&
                path.every((seg, i) => String(this.value[i]) === String(seg))
            )
        },

        isColumnVisible(depth) {
            if (depth === 0) return true
            if (this.activePath.length < depth) return false
            const parentId = this.activePath[depth - 1]
            return (this.nodes[parentId]?.children ?? []).length > 0
        },

        isGroupVisible(depth, parentKey) {
            if (depth === 0) return parentKey === ''
            const currentKey = this.activePath.slice(0, depth).join(PATH_SEP)
            return currentKey === parentKey
        },

        isOptionActive(depth, val) {
            return String(this.activePath[depth] ?? '') === String(val)
        },

        isOptionSelected(depth, val) {
            return Array.isArray(this.value) && String(this.value[depth] ?? '') === String(val)
        },

        pick(depth, val, hasChildren, disabled) {
            if (disabled) return
            const nextPath = [...this.activePath.slice(0, depth), String(val)]
            this.activePath = nextPath

            if (!hasChildren || this.changeOnSelect) {
                this.value = [...nextPath]
                this.$dispatch('change', { value: this.value })
            }
            if (!hasChildren) {
                this.close(true)
            }
        },

        get hasSelection() {
            return Array.isArray(this.value) && this.value.length > 0
        },

        get displayLabel() {
            if (!this.hasSelection) return this.placeholder
            const leafId = String(this.value[this.value.length - 1])
            const node = this.nodes[leafId]
            if (node?.labels?.length) {
                return node.labels.join(this.separator)
            }
            return this.value
                .map((id) => this.nodes[String(id)]?.label ?? String(id))
                .join(this.separator)
        },

        clear() {
            this.value = []
            this.activePath = []
            this.$dispatch('change', { value: [] })
        },

        toggle() {
            if (this.open) this.close(true)
            else this.openPanel()
        },

        onTriggerKeydown(event) {
            if (event.target !== event.currentTarget) return
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
                event.preventDefault()
                this.openPanel()
            }
        },

        openPanel() {
            if (isDisabled(this.$root)) return
            this.activePath = Array.isArray(this.value) ? [...this.value] : []
            this.show()
            this._sync(true)
            if (this.searchable) {
                this.$nextTick(() => {
                    if (this.$refs.search) focusElement(this.$refs.search)
                })
            }
        },

        close(restoreFocus = false) {
            overlay.hide.call(this, restoreFocus)
            if (this.query !== '') this.query = ''
        },

        onToggle(event) {
            overlay.onToggle.call(this, event)
            if (event.target === this.$refs.panel && event.newState === 'closed') {
                if (this.query !== '') this.query = ''
            }
        },
    }
}
