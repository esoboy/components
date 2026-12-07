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

const ITEM_SELECTOR = '[role="treeitem"]'

export function uiTree(config = {}) {
    const multiple = Boolean(config.multiple || config.checkable)
    const normalizeValue = (val) => {
        if (multiple) {
            if (Array.isArray(val)) return normalizeList(val)
            return hasScalarValue(val) ? [String(val)] : []
        }
        return hasScalarValue(val) ? String(val) : ''
    }

    let rootIds = []
    let totalNodeCount = 0
    const computeRoots = (map) =>
        Object.keys(map).filter((id) => !map[id]?.parent || !map[map[id].parent])

    const initialNodes = config.nodes ?? {}
    rootIds = computeRoots(initialNodes)
    totalNodeCount = Object.keys(initialNodes).length
    const defaultExpandAll = Boolean(config.defaultExpandAll)
    const initialExpanded = defaultExpandAll
        ? Object.keys(initialNodes).filter((id) => (initialNodes[id]?.children ?? []).length > 0)
        : normalizeList(config.expanded ?? [])
    const overlay = config.popover ? uiPopover() : null
    let destroyed = false
    let selectionCache = { key: null, selected: new Set(), indeterminate: new Set() }
    let filterCache = { key: '', visible: null }
    let optionsObserver = null
    let lastOptionsRaw = null

    const highlight = createHighlightMethods({
        getContainer: (ctx) => ctx.$refs.tree ?? ctx.$refs.panel ?? ctx.$el,
        getItems: (ctx) => ctx._visibleTreeItems(),
        itemSelector: ITEM_SELECTOR,
    })

    return {
        ...(overlay ?? {}),
        ...highlight,
        multiple,
        checkable: Boolean(config.checkable),
        cascade: config.cascade !== false,
        popover: Boolean(config.popover),
        nodes: initialNodes,
        value: normalizeValue(config.value),
        expanded: [...initialExpanded],
        focusedId: rootIds[0] ?? null,
        query: '',
        activeIndex: -1,
        open: false,
        placeholder: String(config.placeholder ?? ''),
        separator: String(config.separator ?? ', '),
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        _validator: null,

        _syncOptionsFromDom() {
            const script = this.$refs?.optionsData
            if (!script) return
            const raw = script.textContent ?? ''
            if (raw === lastOptionsRaw || raw.trim() === '') return
            lastOptionsRaw = raw
            try {
                const parsed = JSON.parse(raw)
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return
                this.nodes = parsed
                rootIds = computeRoots(parsed)
                totalNodeCount = Object.keys(parsed).length
                selectionCache = { key: null, selected: new Set(), indeterminate: new Set() }
                filterCache = { key: '', visible: null }
                if (defaultExpandAll) {
                    const branchIds = Object.keys(parsed).filter(
                        (id) => (parsed[id]?.children ?? []).length > 0,
                    )
                    const merged = new Set([...this.expanded, ...branchIds])
                    this.expanded = Array.from(merged)
                }
                if (!this.focusedId || !parsed[this.focusedId]) {
                    this.focusedId = rootIds[0] ?? null
                }
            } catch {
                // ignore malformed JSON
            }
        },

        init() {
            overlay?.init.call(this)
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
            if (overlay) {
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
                this.$watch('value', () => {
                    if (!destroyed) this._syncOptionsFromDom()
                })
            } else {
                startOptionsObserver()
            }
            this._validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !this.hasSelection,
                focusTarget: () => this.$refs.trigger ?? this.$refs.tree,
            })
            this.$watch('query', () => {
                this.$nextTick(() => {
                    if (!destroyed) {
                        this.syncHighlight({ preferSelected: !normalizeQuery(this.query) })
                    }
                })
            })
        },

        destroy() {
            destroyed = true
            optionsObserver?.disconnect()
            optionsObserver = null
            this._validator?.destroy()
            overlay?.destroy.call(this)
        },

        itemTabIndex(id) {
            if (this._isDisabled()) return -1
            const key = String(id)
            if (this.nodes[key]?.disabled) return -1
            const active =
                this.focusedId && this.nodes[this.focusedId] ? this.focusedId : rootIds[0]
            return active === key ? 0 : -1
        },

        onItemFocus(id) {
            this.focusedId = String(id)
        },

        _isDisabled() {
            return this.disabled || isDisabled(this.$root)
        },

        clearQuery() {
            clearSearchQuery(this)
        },

        isExpanded(id) {
            if (normalizeQuery(this.query) !== '') return true
            return this.expanded.includes(String(id))
        },

        toggleExpand(id) {
            const key = String(id)
            if (this.expanded.includes(key)) {
                this.expanded = this.expanded.filter((v) => v !== key)
            } else {
                this.expanded = [...this.expanded, key]
            }
        },

        _selectionState() {
            const val = this.value
            const key = Array.isArray(val)
                ? val.map(String).join('\u001F')
                : hasScalarValue(val)
                  ? String(val)
                  : ''
            if (selectionCache.key === key) {
                return selectionCache
            }

            const selected = new Set(
                this.multiple ? normalizeList(val) : hasScalarValue(val) ? [String(val)] : [],
            )
            const indeterminate = new Set()

            if (this.checkable && this.cascade && this.multiple) {
                const visited = new Set()
                const walk = (id) => {
                    if (visited.has(id)) return { total: 0, checked: 0 }
                    visited.add(id)
                    const node = this.nodes[id]
                    const children = node?.children ?? []
                    let descTotal = 0
                    let descChecked = 0
                    for (const childId of children) {
                        const childNode = this.nodes[childId]
                        if (!childNode) continue
                        if (!childNode.disabled) {
                            descTotal += 1
                            if (selected.has(childId)) descChecked += 1
                        }
                        const sub = walk(childId)
                        descTotal += sub.total
                        descChecked += sub.checked
                    }
                    if (
                        descTotal > 0 &&
                        descChecked > 0 &&
                        descChecked < descTotal &&
                        !selected.has(id)
                    ) {
                        indeterminate.add(id)
                    }
                    return { total: descTotal, checked: descChecked }
                }
                for (const rootId of rootIds) {
                    walk(rootId)
                }
            }

            selectionCache = { key, selected, indeterminate }
            return selectionCache
        },

        isSelected(id) {
            return this._selectionState().selected.has(String(id))
        },

        _allDescendants(id) {
            const result = []
            const stack = [...(this.nodes[String(id)]?.children ?? [])]
            while (stack.length) {
                const current = stack.shift()
                const node = this.nodes[current]
                if (!node) continue
                result.push(current)
                if (node.children?.length) stack.push(...node.children)
            }
            return result
        },

        _descendants(id) {
            return this._allDescendants(id).filter((d) => !this.nodes[d]?.disabled)
        },

        isIndeterminate(id) {
            if (!this.checkable || !this.cascade || !this.multiple) return false
            return this._selectionState().indeterminate.has(String(id))
        },

        select(id) {
            if (this._isDisabled()) return
            const key = String(id)
            const node = this.nodes[key]
            if (!node || node.disabled) return

            if (!this.multiple) {
                this.value = key
                if (overlay) this.close(true)
                this.$dispatch('change', { value: this.value })
                return
            }

            const set = new Set(normalizeList(this.value))
            const willSelect = !set.has(key)

            if (willSelect) {
                set.add(key)
                if (this.checkable && this.cascade) {
                    for (const d of this._descendants(key)) set.add(d)
                }
            } else {
                set.delete(key)
                if (this.checkable && this.cascade) {
                    for (const d of this._descendants(key)) set.delete(d)
                }
            }

            if (this.checkable && this.cascade) {
                let parentId = node.parent
                while (parentId) {
                    const parentNode = this.nodes[parentId]
                    if (!parentNode || parentNode.disabled) break
                    const enabledChildren = (parentNode.children ?? []).filter(
                        (c) => !this.nodes[c]?.disabled,
                    )
                    if (enabledChildren.length > 0 && enabledChildren.every((c) => set.has(c))) {
                        set.add(parentId)
                    } else {
                        set.delete(parentId)
                    }
                    parentId = parentNode.parent ?? null
                }
            }

            this.value = Array.from(set)
            this.$dispatch('change', { value: this.value })
        },

        _visibleFilterSet() {
            const q = normalizeQuery(this.query)
            if (!q) return null
            if (filterCache.key === q && filterCache.visible) {
                return filterCache.visible
            }

            const visible = new Set()
            const visited = new Set()
            const walk = (id, ancestorMatched) => {
                if (visited.has(id)) return false
                visited.add(id)
                const node = this.nodes[id]
                if (!node) return false
                const selfMatched = ancestorMatched || matchesSearch(node.label, this.query)
                let childMatched = false
                for (const childId of node.children ?? []) {
                    if (walk(childId, selfMatched)) childMatched = true
                }
                if (selfMatched || childMatched) {
                    visible.add(id)
                    return true
                }
                return false
            }

            for (const rootId of rootIds) {
                walk(rootId, false)
            }

            filterCache = { key: q, visible }
            return visible
        },

        matchesFilter(id) {
            const key = String(id)
            const visible = this._visibleFilterSet()
            return visible === null ? Boolean(this.nodes[key]) : visible.has(key)
        },

        get visibleNodeCount() {
            const visible = this._visibleFilterSet()
            return visible === null ? totalNodeCount : visible.size
        },

        get hasSelection() {
            return this.multiple
                ? Array.isArray(this.value) && this.value.length > 0
                : hasScalarValue(this.value)
        },

        get selectedValues() {
            if (this.multiple) return normalizeList(this.value)
            return hasScalarValue(this.value) ? [String(this.value)] : []
        },

        get displayLabel() {
            if (!this.hasSelection) return this.placeholder
            const labels = this.selectedValues
                .map((v) => this.nodes[String(v)]?.label ?? String(v))
                .filter(Boolean)
            return labels.join(this.separator)
        },

        clear() {
            if (this._isDisabled()) return
            this.value = this.multiple ? [] : ''
            this.$dispatch('change', { value: this.value })
        },

        _visibleTreeItems() {
            const container = this.$refs.tree ?? this.$refs.panel ?? this.$el
            if (!container) return []
            return Array.from(container.querySelectorAll(ITEM_SELECTOR)).filter(
                (el) =>
                    !isDisabled(el) &&
                    el.offsetParent !== null &&
                    (!el.dataset.nodeId || this.matchesFilter(el.dataset.nodeId)),
            )
        },

        activateHighlighted() {
            const items = this._visibleTreeItems()
            const target = items[this.activeIndex] ?? items[0]
            const id = target?.dataset?.nodeId
            if (!id) return false
            this.select(id)
            return true
        },

        onSearchKeydown(event) {
            if (isComposingEvent(event)) return

            if (event.key === 'Escape') {
                if (overlay && this.open) {
                    event.preventDefault()
                    event.stopPropagation()
                    this.close(true)
                } else if (!overlay && this.query !== '') {
                    event.preventDefault()
                    event.stopPropagation()
                    this.clearQuery()
                }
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
            if (!overlay || this._isDisabled()) return
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                if (destroyed || !this.open) return
                this.syncHighlight({ preferSelected: !normalizeQuery(this.query) })
                if (this.$refs.search) {
                    focusElement(this.$refs.search)
                } else {
                    const items = this._visibleTreeItems()
                    focusElement(items[0] ?? this.$refs.panel)
                }
            })
        },

        close(restoreFocus = false) {
            if (overlay) {
                overlay.hide.call(this, restoreFocus)
            }
            if (this.query !== '') this.query = ''
        },

        onToggle(event) {
            if (overlay) {
                overlay.onToggle.call(this, event)
            }
            if (event.target === this.$refs.panel && event.newState === 'closed') {
                if (this.query !== '') this.query = ''
            }
        },

        onKeydown(event) {
            if (isComposingEvent(event)) return

            if (this.$refs.search && document.activeElement === this.$refs.search) {
                return
            }

            if (event.key === 'Escape' && overlay) {
                event.preventDefault()
                event.stopPropagation()
                this.close(true)
                return
            }

            const items = this._visibleTreeItems()
            const current = document.activeElement?.closest(ITEM_SELECTOR)
            const idx = items.indexOf(current)
            if (idx === -1) return

            const id = current.dataset.nodeId
            if (event.key === 'ArrowDown') {
                event.preventDefault()
                focusElement(items[(idx + 1) % items.length])
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                focusElement(items[(idx - 1 + items.length) % items.length])
            } else if (event.key === 'Home') {
                event.preventDefault()
                focusElement(items[0])
            } else if (event.key === 'End') {
                event.preventDefault()
                focusElement(items[items.length - 1])
            } else if (event.key === 'ArrowRight' && id) {
                const children = this.nodes[id]?.children ?? []
                if (children.length > 0) {
                    event.preventDefault()
                    if (!this.isExpanded(id)) {
                        this.toggleExpand(id)
                    } else {
                        const firstChild = items[idx + 1]
                        if (firstChild && this.nodes[firstChild.dataset.nodeId]?.parent === id) {
                            focusElement(firstChild)
                        }
                    }
                }
            } else if (event.key === 'ArrowLeft' && id) {
                const hasChildren = (this.nodes[id]?.children ?? []).length > 0
                if (hasChildren && this.isExpanded(id)) {
                    event.preventDefault()
                    this.toggleExpand(id)
                } else {
                    const parentId = this.nodes[id]?.parent
                    if (parentId) {
                        const parentEl = items.find((el) => el.dataset.nodeId === parentId)
                        if (parentEl) {
                            event.preventDefault()
                            focusElement(parentEl)
                        }
                    }
                }
            } else if ((event.key === 'Enter' || event.key === ' ') && id) {
                event.preventDefault()
                this.select(id)
            }
        },
    }
}
