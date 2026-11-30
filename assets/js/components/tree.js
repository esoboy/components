import { focusElement, isDisabled, visibleItems } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'
import {
    clearSearchQuery,
    createHighlightMethods,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
} from '../core/search.js'
import { hasScalarValue, hasValue, normalizeList } from '../core/value.js'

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

    const nodes = config.nodes ?? {}
    const initialExpanded = config.defaultExpandAll
        ? Object.keys(nodes).filter((id) => (nodes[id]?.children ?? []).length > 0)
        : normalizeList(config.expanded ?? [])
    const overlay = config.popover ? uiPopover() : null
    let destroyed = false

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
        value: normalizeValue(config.value),
        expanded: [...initialExpanded],
        query: '',
        activeIndex: -1,
        open: false,
        placeholder: String(config.placeholder ?? ''),
        separator: String(config.separator ?? ', '),
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        _validator: null,

        init() {
            overlay?.init.call(this)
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
            this._validator?.destroy()
            overlay?.destroy.call(this)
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

        isSelected(id) {
            const key = String(id)
            if (this.multiple) {
                return hasValue(this.value, key)
            }
            return hasScalarValue(this.value) && String(this.value) === key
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

        _hasMatchingAncestor(id) {
            let parentId = this.nodes[String(id)]?.parent ?? null
            while (parentId) {
                const parent = this.nodes[parentId]
                if (!parent) break
                if (matchesSearch(parent.label, this.query)) return true
                parentId = parent.parent ?? null
            }
            return false
        },

        isIndeterminate(id) {
            if (!this.checkable || !this.cascade || !this.multiple) return false
            const descendants = this._descendants(id)
            if (!descendants.length) return false
            const selected = new Set(normalizeList(this.value))
            const checkedCount = descendants.filter((d) => selected.has(d)).length
            return (
                checkedCount > 0 && checkedCount < descendants.length && !selected.has(String(id))
            )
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

        matchesFilter(id) {
            const q = normalizeQuery(this.query)
            if (!q) return true
            const key = String(id)
            const node = this.nodes[key]
            if (!node) return false
            if (matchesSearch(node.label, this.query)) return true
            if (this._hasMatchingAncestor(key)) return true
            return this._allDescendants(key).some((d) =>
                matchesSearch(this.nodes[d]?.label ?? '', this.query),
            )
        },

        get visibleNodeCount() {
            const keys = Object.keys(this.nodes)
            if (!normalizeQuery(this.query)) return keys.length
            let count = 0
            for (const key of keys) {
                if (this.matchesFilter(key)) count += 1
            }
            return count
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
                event.preventDefault()
                event.stopPropagation()
                if (overlay) {
                    this.close(true)
                } else if (this.query !== '') {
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
                    const items = visibleItems(this.$refs.tree ?? this.$refs.panel, ITEM_SELECTOR)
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
