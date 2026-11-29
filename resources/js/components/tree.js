import { focusElement, isDisabled, visibleItems } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'
import { uiPopover } from '../core/overlay.js'
import {
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    setHighlightedItem,
} from '../core/search.js'

const ITEM_SELECTOR = '[role="treeitem"]'

export function uiTree(config = {}) {
    const multiple = Boolean(config.multiple || config.checkable)
    const normalizeValue = (val) => {
        if (multiple) {
            if (Array.isArray(val)) return val.map((v) => String(v))
            return val !== null && val !== undefined && val !== '' ? [String(val)] : []
        }
        return val !== null && val !== undefined ? String(val) : ''
    }

    const nodes = config.nodes ?? {}
    const initialExpanded = config.defaultExpandAll
        ? Object.keys(nodes).filter((id) => (nodes[id]?.children ?? []).length > 0)
        : (config.expanded ?? []).map((v) => String(v))
    const overlay = config.popover ? uiPopover() : null

    return {
        ...(overlay ?? {}),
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
        required: Boolean(config.required),
        _validator: null,

        init() {
            overlay?.init.call(this)
            this._validator = bindStepValidation(this.$el, {
                required: this.required,
                isEmpty: () => !this.hasSelection,
                focusTarget: () => this.$refs.trigger ?? this.$refs.tree,
            })
            this.$watch('value', () => {
                if (this.hasSelection) this._validator?.clear()
            })
            this.$watch('query', () => {
                this.$nextTick(() =>
                    this.syncHighlight({ preferSelected: !normalizeQuery(this.query) }),
                )
            })
        },

        destroy() {
            this._validator?.destroy()
            overlay?.destroy.call(this)
        },

        clearQuery() {
            this.query = ''
            if (this.$refs.search) focusElement(this.$refs.search)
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
                return Array.isArray(this.value) && this.value.includes(key)
            }
            return String(this.value ?? '') === key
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
            const selected = new Set(Array.isArray(this.value) ? this.value : [])
            const checkedCount = descendants.filter((d) => selected.has(d)).length
            return (
                checkedCount > 0 && checkedCount < descendants.length && !selected.has(String(id))
            )
        },

        select(id) {
            const key = String(id)
            const node = this.nodes[key]
            if (!node || node.disabled) return

            if (!this.multiple) {
                this.value = key
                if (this.$refs.panel) this.close(true)
                this.$dispatch('change', { value: this.value })
                return
            }

            const set = new Set(Array.isArray(this.value) ? this.value : [])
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
                    const enabledChildren = (parentNode?.children ?? []).filter(
                        (c) => !this.nodes[c]?.disabled,
                    )
                    if (enabledChildren.length > 0 && enabledChildren.every((c) => set.has(c))) {
                        set.add(parentId)
                    } else {
                        set.delete(parentId)
                    }
                    parentId = parentNode?.parent ?? null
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
                : Boolean(this.value)
        },

        get selectedValues() {
            if (this.multiple) return Array.isArray(this.value) ? this.value : []
            return this.value ? [String(this.value)] : []
        },

        get displayLabel() {
            if (!this.hasSelection) return this.placeholder
            const labels = this.selectedValues
                .map((v) => this.nodes[String(v)]?.label ?? String(v))
                .filter(Boolean)
            return labels.join(this.separator)
        },

        clear() {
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

        syncHighlight({ preferSelected = false } = {}) {
            const container = this.$refs.tree ?? this.$refs.panel ?? this.$el
            if (!container) return
            const items = this._visibleTreeItems()
            if (!items.length) {
                this.activeIndex = setHighlightedItem(container, [], -1, this.$refs.search)
                return
            }

            let targetIndex = 0
            if (preferSelected) {
                const selectedIdx = items.findIndex(
                    (el) => el.getAttribute('aria-selected') === 'true',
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
            const container = this.$refs.tree ?? this.$refs.panel ?? this.$el
            if (!container) return
            const items = this._visibleTreeItems()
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
            const item = event.target?.closest?.(ITEM_SELECTOR)
            if (!item || isDisabled(item)) return
            const container = this.$refs.tree ?? this.$refs.panel ?? this.$el
            if (!container) return
            const items = this._visibleTreeItems()
            const idx = items.indexOf(item)
            if (idx >= 0 && idx !== this.activeIndex) {
                this.activeIndex = setHighlightedItem(container, items, idx, this.$refs.search)
            }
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
                if (this.$refs.panel) {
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
            if (event.target !== event.currentTarget) return
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
                event.preventDefault()
                this.openPanel()
            }
        },

        openPanel() {
            if (isDisabled(this.$root)) return
            if (overlay) {
                this.show()
                this._sync(true)
            } else {
                this.open = true
                const panel = this.$refs.panel
                const trigger = this.$refs.trigger
                if (panel && trigger) {
                    const width = Math.round(trigger.getBoundingClientRect().width)
                    if (width > 0) panel.style.setProperty('--anchor-width', `${width}px`)
                }
                if (panel && !panel.matches(':popover-open')) {
                    try {
                        panel.showPopover()
                    } catch {
                        // ignore
                    }
                }
            }

            this.$nextTick(() => {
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
            } else {
                this.open = false
                const panel = this.$refs.panel
                if (panel && panel.matches(':popover-open')) {
                    try {
                        panel.hidePopover()
                    } catch {
                        // ignore
                    }
                }
                if (restoreFocus && this.$refs.trigger) focusElement(this.$refs.trigger)
            }
            if (this.query !== '') this.query = ''
        },

        onToggle(event) {
            if (overlay) {
                overlay.onToggle.call(this, event)
            } else {
                this.open = event.newState === 'open'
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

            if (event.key === 'Escape' && this.$refs.panel) {
                event.preventDefault()
                event.stopPropagation()
                this.close(true)
                return
            }

            const container = this.$refs.tree ?? this.$refs.panel ?? this.$el
            const items = Array.from(container.querySelectorAll(ITEM_SELECTOR)).filter(
                (el) => el.offsetParent !== null,
            )
            const current = document.activeElement?.closest(ITEM_SELECTOR)
            const idx = items.indexOf(current)
            if (idx === -1) return

            const id = current.dataset.nodeId
            if (event.key === 'ArrowDown') {
                event.preventDefault()
                items[(idx + 1) % items.length]?.focus()
            } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                items[(idx - 1 + items.length) % items.length]?.focus()
            } else if (event.key === 'ArrowRight' && id) {
                const hasChildren = (this.nodes[id]?.children ?? []).length > 0
                if (hasChildren && !this.isExpanded(id)) {
                    event.preventDefault()
                    this.toggleExpand(id)
                }
            } else if (event.key === 'ArrowLeft' && id) {
                if (this.isExpanded(id)) {
                    event.preventDefault()
                    this.toggleExpand(id)
                }
            } else if ((event.key === 'Enter' || event.key === ' ') && id) {
                event.preventDefault()
                this.select(id)
            }
        },
    }
}
