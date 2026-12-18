import {
    createDisabledResolver,
    createOptionsDataObserver,
    focusElement,
    isDisabled,
} from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { navigateItems } from '../core/keyboard.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'
import {
    clearSearchQuery,
    createHighlightMethods,
    isComposingEvent,
    normalizeQuery,
    searchMatcher,
} from '../core/search.js'
import { hasScalarValue, normalizeList, syncKeys, toggleListValue } from '../core/value.js'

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

    const computeRoots = (map) =>
        Object.keys(map).filter((id) => !map[id]?.parent || !map[map[id].parent])

    let nodes = config.nodes ?? {}
    let rootIds = computeRoots(nodes)
    const defaultExpandAll = Boolean(config.defaultExpandAll)
    const initialExpanded = defaultExpandAll
        ? Object.keys(nodes).filter((id) => nodes[id]?.children?.length)
        : normalizeList(config.expanded ?? [])
    const initialValue = normalizeValue(config.value)
    const selection = (val) =>
        new Set(multiple ? normalizeList(val) : hasScalarValue(val) ? [String(val)] : [])
    const selected = selection(initialValue)

    // The options snapshot is replaced as a whole by _applyNodes. Traverse it once per change.
    function partialKeys(keys) {
        const partial = new Set()
        if (!config.checkable || config.cascade === false || !keys.size) return partial
        const visited = new Set()
        function walk(id) {
            if (visited.has(id)) return { total: 0, checked: 0 }
            visited.add(id)
            let total = 0
            let checked = 0
            for (const child of nodes[id]?.children ?? []) {
                const node = nodes[child]
                if (!node) continue
                if (!node.disabled) {
                    total++
                    if (keys.has(child)) checked++
                }
                if (!node.children?.length) continue
                const sub = walk(child)
                total += sub.total
                checked += sub.checked
            }
            if (checked && checked < total && !keys.has(id)) partial.add(id)
            return { total, checked }
        }
        for (const root of rootIds) walk(root)
        return partial
    }

    const overlay = config.popover ? uiPopover() : null
    const disabledState = createDisabledResolver(config.disabled)
    let destroyed = false
    let filterCache = { key: '', visible: null }
    let optionsObserver = null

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
        nodes,
        totalNodeCount: Object.keys(nodes).length,
        value: initialValue,
        selectedKeys: selected,
        partialKeys: partialKeys(selected),
        expanded: initialExpanded,
        expandedKeys: new Set(initialExpanded),
        focusedId: rootIds[0] ?? null,
        query: '',
        activeIndex: -1,
        open: false,
        placeholder: String(config.placeholder ?? ''),
        separator: String(config.separator ?? ', '),
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        _validator: null,

        _applyNodes(parsed) {
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return
            nodes = parsed
            this.nodes = parsed
            rootIds = computeRoots(parsed)
            this.totalNodeCount = Object.keys(parsed).length
            syncKeys(this.partialKeys, partialKeys(selected))
            filterCache = { key: '', visible: null }
            if (defaultExpandAll) {
                const branchIds = Object.keys(parsed).filter(
                    (id) => (parsed[id]?.children ?? []).length > 0,
                )
                const merged = new Set([...this.expanded, ...branchIds])
                this.expanded = Array.from(merged)
                syncKeys(this.expandedKeys, merged)
            }
            if (!this.focusedId || !parsed[this.focusedId]) {
                this.focusedId = rootIds[0] ?? null
            }
        },

        _syncOptionsFromDom() {
            if (optionsObserver) {
                optionsObserver.sync()
                return
            }
            const raw = this.$refs?.optionsData?.textContent?.trim()
            if (!raw) return
            try {
                this._applyNodes(JSON.parse(raw))
            } catch {}
        },

        init() {
            disabledState.init(this.$root)
            overlay?.init.call(this)
            this.$watch('value', (value) => {
                const next = selection(value)
                syncKeys(this.selectedKeys, next)
                syncKeys(this.partialKeys, partialKeys(next))
                if (overlay) optionsObserver?.sync()
            })
            optionsObserver = createOptionsDataObserver(
                () => this.$refs?.optionsData,
                (parsed) => {
                    if (!destroyed) this._applyNodes(parsed)
                },
            )
            optionsObserver.sync()
            this.$watch('expanded', (expanded) => {
                syncKeys(this.expandedKeys, new Set(normalizeList(expanded)))
            })

            if (overlay) {
                if (this.open) optionsObserver.start()
                this.$watch('open', (isOpen) => {
                    if (destroyed) return
                    if (isOpen) {
                        optionsObserver.sync()
                        optionsObserver.start()
                    } else {
                        optionsObserver.stop()
                    }
                })
            } else {
                optionsObserver.start()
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
            optionsObserver?.stop()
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
            return disabledState.check(this.$root)
        },

        clearQuery() {
            clearSearchQuery(this)
        },

        isExpanded(id) {
            if (normalizeQuery(this.query) !== '') return true
            return this.expandedKeys.has(String(id))
        },

        toggleExpand(id) {
            this.expanded = toggleListValue(this.expanded, id, { stringify: true })
        },

        isSelected(id) {
            return this.selectedKeys.has(String(id))
        },

        _allDescendants(id) {
            const result = []
            const queue = [...(this.nodes[String(id)]?.children ?? [])]
            for (let head = 0; head < queue.length; head += 1) {
                const current = queue[head]
                const node = this.nodes[current]
                if (!node) continue
                result.push(current)
                if (node.children?.length) queue.push(...node.children)
            }
            return result
        },

        _descendants(id) {
            return this._allDescendants(id).filter((d) => !this.nodes[d]?.disabled)
        },

        isIndeterminate(id) {
            return this.partialKeys.has(String(id))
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
            if (filterCache.key === q && filterCache.nodes === this.nodes) {
                return filterCache.visible
            }

            const matches = searchMatcher(q)
            const visible = new Set()
            const visited = new Set()
            const walk = (id, ancestorMatched) => {
                if (visited.has(id)) return false
                visited.add(id)
                const node = nodes[id]
                if (!node) return false
                const selfMatched = ancestorMatched || matches(node.label)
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

            filterCache = { key: q, nodes: this.nodes, visible }
            return visible
        },

        matchesFilter(id) {
            const key = String(id)
            const visible = this._visibleFilterSet()
            return visible === null ? Boolean(this.nodes[key]) : visible.has(key)
        },

        get visibleNodeCount() {
            const visible = this._visibleFilterSet()
            return visible === null ? this.totalNodeCount : visible.size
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
            if (navigateItems(event, items, { orientation: 'vertical', loop: true })) {
                return
            }
            if (event.key === 'ArrowRight' && id) {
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
