import { focusElement, isDisabled } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'
import {
    clearSearchQuery,
    createHighlightMethods,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
} from '../core/search.js'
import { hasScalarValue, normalizeList } from '../core/value.js'

const PATH_SEP = '\u001F'
const RESULT_SELECTOR = '[data-slot="cascader-result"]'

export function uiCascader(config = {}) {
    const initialVal = Array.isArray(config.value)
        ? normalizeList(config.value)
        : hasScalarValue(config.value)
          ? [String(config.value)]
          : []
    const overlay = uiPopover()
    const highlight = createHighlightMethods({
        getContainer: (ctx) => ctx.$refs.results,
        getItems: (ctx) => ctx._resultItems(),
        itemSelector: RESULT_SELECTOR,
    })
    let destroyed = false
    let optionsObserver = null
    let lastOptionsRaw = null

    return {
        ...overlay,
        nodes: config.nodes ?? {},
        value: [...initialVal],
        activePath: [...initialVal],
        changeOnSelect: Boolean(config.changeOnSelect),
        searchable: Boolean(config.searchable),
        separator: String(config.separator ?? ' / '),
        placeholder: String(config.placeholder ?? ''),
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        query: '',
        activeIndex: -1,
        _validator: null,

        _nodeForPath(path) {
            if (!Array.isArray(path) || path.length === 0) return null
            const fullKey = path.map(String).join(PATH_SEP)
            return this.nodes[fullKey] ?? this.nodes[String(path[path.length - 1])] ?? null
        },

        _syncOptionsFromDom() {
            const script = this.$refs?.optionsData
            if (!script) return
            const raw = script.textContent ?? ''
            if (raw === lastOptionsRaw || raw.trim() === '') return
            lastOptionsRaw = raw
            try {
                const parsed = JSON.parse(raw)
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    this.nodes = parsed
                }
            } catch {
                // ignore malformed JSON
            }
        },

        init() {
            overlay.init.call(this)
            const optionsScript = this.$refs?.optionsData
            if (optionsScript) {
                lastOptionsRaw = optionsScript.textContent ?? ''
            }
            const startOptionsObserver = () => {
                if (
                    destroyed ||
                    optionsObserver ||
                    !optionsScript ||
                    typeof MutationObserver === 'undefined'
                ) {
                    return
                }
                optionsObserver = new MutationObserver(() => {
                    if (!destroyed) this._syncOptionsFromDom()
                })
                optionsObserver.observe(optionsScript, {
                    childList: true,
                    characterData: true,
                    subtree: true,
                })
            }
            const stopOptionsObserver = () => {
                optionsObserver?.disconnect()
                optionsObserver = null
            }
            if (this.open) startOptionsObserver()
            this.$watch('open', (isOpen) => {
                if (destroyed) return
                if (isOpen) {
                    this._syncOptionsFromDom()
                    startOptionsObserver()
                } else {
                    stopOptionsObserver()
                }
            })
            this._validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !this.hasSelection,
                focusTarget: () => this.$refs.trigger,
            })
            this.$watch('value', (next) => {
                this._syncOptionsFromDom()
                if (Array.isArray(next)) {
                    this.activePath = normalizeList(next)
                } else if (hasScalarValue(next)) {
                    this.activePath = [String(next)]
                } else {
                    this.activePath = []
                }
            })
            this.$watch('query', () => {
                this.$nextTick(() => {
                    if (!destroyed) this.syncResultHighlight()
                })
            })
        },

        destroy() {
            destroyed = true
            optionsObserver?.disconnect()
            optionsObserver = null
            this._validator?.destroy()
            overlay.destroy.call(this)
        },

        _isDisabled() {
            return this.disabled || isDisabled(this.$root)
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
                const pathDisabled = path.some((_, idx) =>
                    Boolean(this._nodeForPath(path.slice(0, idx + 1))?.disabled),
                )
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
            clearSearchQuery(this)
        },

        _resultItems() {
            const container = this.$refs.results
            if (!container) return []
            return Array.from(container.querySelectorAll(RESULT_SELECTOR)).filter(
                (el) => !isDisabled(el),
            )
        },

        syncResultHighlight() {
            if (!this.$refs.results || !this.isSearching) {
                this.activeIndex = -1
                this.$refs.search?.removeAttribute('aria-activedescendant')
                return
            }
            highlight.syncHighlight.call(this)
        },

        moveResultHighlight(delta) {
            highlight.moveHighlight.call(this, delta)
        },

        onResultsPointerMove(event) {
            highlight.onListPointerMove.call(this, event)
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
                const items = this._resultItems()
                const target = items[this.activeIndex] ?? items[0]
                target?.click()
            }
        },

        onPanelKeydown(event) {
            if (isComposingEvent(event)) return
            if (this.$refs.search && event.target === this.$refs.search) return
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.close(true)
                return
            }

            const option = event.target?.closest?.('[data-slot="cascader-option"]')
            const column = option?.closest?.('[data-slot="cascader-column"]')
            if (!option || !column) return

            const visibleColOptions = (col) =>
                Array.from(
                    col.querySelectorAll('[data-slot="cascader-option"]:not(:disabled)'),
                ).filter((el) => el.offsetParent !== null)
            const colOptions = visibleColOptions(column)
            const idx = colOptions.indexOf(option)
            if (idx === -1) return

            if (event.key === 'ArrowDown') {
                event.preventDefault()
                focusElement(colOptions[(idx + 1) % colOptions.length])
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                focusElement(colOptions[(idx - 1 + colOptions.length) % colOptions.length])
            } else if (event.key === 'Home') {
                event.preventDefault()
                focusElement(colOptions[0])
            } else if (event.key === 'End') {
                event.preventDefault()
                focusElement(colOptions.at(-1))
            } else if (event.key === 'ArrowRight') {
                const nextCol = column.nextElementSibling
                if (nextCol && nextCol.offsetParent !== null) {
                    const nextOpt = visibleColOptions(nextCol)[0]
                    if (nextOpt) {
                        event.preventDefault()
                        focusElement(nextOpt)
                    }
                }
            } else if (event.key === 'ArrowLeft') {
                const prevCol = column.previousElementSibling
                if (prevCol && prevCol.offsetParent !== null) {
                    const prevOpts = visibleColOptions(prevCol)
                    const activeOpt =
                        prevOpts.find((el) => el.hasAttribute('data-active')) ?? prevOpts[0]
                    if (activeOpt) {
                        event.preventDefault()
                        focusElement(activeOpt)
                    }
                }
            }
        },

        pickPath(path, disabled = false) {
            if (this._isDisabled() || disabled || !Array.isArray(path)) return
            const next = normalizeList(path)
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
            const node = this._nodeForPath(this.activePath.slice(0, depth))
            return (node?.children ?? []).length > 0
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
            if (this._isDisabled() || disabled) return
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
            const path = this.value.map(String)
            const node = this._nodeForPath(path)
            if (node?.labels?.length) {
                return node.labels.join(this.separator)
            }
            return path
                .map((id, idx) => this._nodeForPath(path.slice(0, idx + 1))?.label ?? id)
                .join(this.separator)
        },

        clear() {
            if (this._isDisabled()) return
            this.value = []
            this.activePath = []
            this.$dispatch('change', { value: [] })
        },

        toggle() {
            if (this.open) this.close(true)
            else this.openPanel()
        },

        onTriggerKeydown(event) {
            if (isPickerTriggerKey(event)) {
                event.preventDefault()
                this.openPanel()
            }
        },

        openPanel() {
            if (this._isDisabled()) return
            this.activePath = Array.isArray(this.value) ? normalizeList(this.value) : []
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                if (destroyed || !this.open) return
                if (this.searchable && this.$refs.search) {
                    focusElement(this.$refs.search)
                } else {
                    const first = this.$refs.panel?.querySelector(
                        '[data-slot="cascader-option"]:not(:disabled)',
                    )
                    focusElement(first ?? this.$refs.panel)
                }
            })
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
