import { observeElementResize } from '../core/dom.js'
import { hasValue, normalizeList, toggleListValue } from '../core/value.js'

const INTERACTIVE_ROW_SELECTOR =
    'a, button, input, select, textarea, label, [role="button"], [role="menuitem"], [role="option"], [data-column-select]'
const STORAGE_PREFIX = 'esoboy-ui:data-table:columns:'

function resolvePluralTemplate(template, count) {
    if (!template.includes('|')) {
        return template.replace(':count', String(count))
    }
    const parts = template.split('|')
    for (const part of parts) {
        const exact = /^\{(\d+)\}\s*(.*)$/.exec(part.trim())
        if (exact && Number(exact[1]) === count) {
            return exact[2].replace(':count', String(count))
        }
        const range = /^\[(\d+|\*),(\d+|\*)\]\s*(.*)$/.exec(part.trim())
        if (range) {
            const min = range[1] === '*' ? -Infinity : Number(range[1])
            const max = range[2] === '*' ? Infinity : Number(range[2])
            if (count >= min && count <= max) {
                return range[3].replace(':count', String(count))
            }
        }
    }
    const fallback = count === 1 ? parts[0] : (parts[parts.length - 1] ?? parts[0])
    return fallback.replace(/^\{[^}]+\}\s*|^\[[^\]]+\]\s*/, '').replace(':count', String(count))
}

function readStoredLayout(storageKey) {
    if (!storageKey || typeof window === 'undefined' || !window.localStorage) {
        return null
    }
    try {
        const raw = window.localStorage.getItem(STORAGE_PREFIX + storageKey)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
            return { hidden: parsed.map(String), order: null }
        }
        if (parsed && typeof parsed === 'object') {
            return {
                hidden: Array.isArray(parsed.hidden) ? parsed.hidden.map(String) : null,
                order: Array.isArray(parsed.order) ? parsed.order.map(String) : null,
            }
        }
        return null
    } catch {
        return null
    }
}

function writeStoredLayout(storageKey, hidden, order) {
    if (!storageKey || typeof window === 'undefined' || !window.localStorage) {
        return
    }
    try {
        window.localStorage.setItem(STORAGE_PREFIX + storageKey, JSON.stringify({ hidden, order }))
    } catch {
        // Ignore storage quota / privacy mode failures.
    }
}

function clearStoredLayout(storageKey) {
    if (!storageKey || typeof window === 'undefined' || !window.localStorage) {
        return
    }
    try {
        window.localStorage.removeItem(STORAGE_PREFIX + storageKey)
    } catch {
        // Ignore storage failures.
    }
}

function isEditableElement(el) {
    if (!el || el.nodeType !== 1) return false
    const tag = el.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
    return Boolean(el.isContentEditable)
}

function mergeColumnOrder(storedOrder, defaultOrder) {
    if (!Array.isArray(storedOrder) || storedOrder.length === 0) {
        return [...defaultOrder]
    }
    const valid = new Set(defaultOrder)
    const merged = []
    for (const key of storedOrder) {
        if (valid.has(key) && !merged.includes(key)) {
            merged.push(key)
        }
    }
    for (const key of defaultOrder) {
        if (!merged.includes(key)) {
            merged.push(key)
        }
    }
    return merged
}

export function uiDataTable(config = {}) {
    const persistKey =
        typeof config.persist === 'string' && config.persist.trim() !== ''
            ? config.persist.trim()
            : null
    const minVisibleColumns = Math.max(0, Number(config.minVisibleColumns ?? 1))

    let rootEl = null
    let allColumnKeys = []
    let columnMeta = {}
    let defaultOrder = []
    let defaultHidden = []
    let cleanupBodyObserver = () => {}
    let cleanupScrollResize = () => {}
    let scrollRaf = null
    let destroyed = false
    let pendingShift = false

    return {
        selected: normalizeList(config.selected),
        pageRowKeys: [],
        lastSelectedKey: null,
        columnOrder: [],
        hiddenColumns: [],
        draggingColumn: null,
        dragOverColumn: null,
        dragOverSide: null,
        scrolledStart: false,
        scrolledEnd: false,
        selectedTemplate: String(config.selectedTemplate ?? ':count'),

        init() {
            rootEl = this.$root || this.$el
            this.$nextTick(() => {
                if (destroyed) return
                this.discoverColumns(true)
                this.refreshPageRows()
                this.applyColumnLayout()
                this._syncScrollEdges()

                const tbody = this.$refs.tbody || rootEl?.querySelector('tbody')
                if (tbody && typeof MutationObserver !== 'undefined') {
                    let bodyScheduled = false
                    const observer = new MutationObserver(() => {
                        if (destroyed || bodyScheduled) return
                        bodyScheduled = true
                        queueMicrotask(() => {
                            bodyScheduled = false
                            if (destroyed) return
                            this.refreshPageRows()
                            this.applyColumnLayout()
                            this._syncScrollEdges()
                        })
                    })
                    observer.observe(tbody, { childList: true })
                    cleanupBodyObserver = () => observer.disconnect()
                }

                if (this.$refs.scroll) {
                    cleanupScrollResize = observeElementResize(this.$refs.scroll, () => {
                        if (!destroyed) this.onScroll()
                    })
                }
            })
        },

        destroy() {
            destroyed = true
            if (scrollRaf !== null) {
                cancelAnimationFrame(scrollRaf)
                scrollRaf = null
            }
            cleanupBodyObserver()
            cleanupScrollResize()
        },

        get orderedColumns() {
            return this.columnOrder.map((key) => columnMeta[key]).filter(Boolean)
        },

        get hideableColumns() {
            return this.orderedColumns.filter((col) => col.hideable)
        },

        get selectedCountText() {
            const count = Array.isArray(this.selected) ? this.selected.length : 0
            return resolvePluralTemplate(this.selectedTemplate, count)
        },

        get allPageSelected() {
            if (this.pageRowKeys.length === 0) return false
            const sel = new Set(normalizeList(this.selected))
            return this.pageRowKeys.every((k) => sel.has(k))
        },

        get somePageSelected() {
            if (this.pageRowKeys.length === 0) return false
            const sel = new Set(normalizeList(this.selected))
            let count = 0
            for (const k of this.pageRowKeys) {
                if (sel.has(k)) count += 1
            }
            return count > 0 && count < this.pageRowKeys.length
        },

        refreshPageRows() {
            const scope = rootEl || this.$root || this.$el
            const tbody = this.$refs.tbody || scope?.querySelector('tbody')
            if (!tbody) {
                this.pageRowKeys = []
                return
            }

            const selectCells = Array.from(tbody.querySelectorAll('[data-selectable-key]'))
            if (selectCells.length > 0) {
                this.pageRowKeys = selectCells
                    .filter((cell) => !cell.hasAttribute('data-disabled'))
                    .map((cell) => String(cell.dataset.selectableKey ?? ''))
                    .filter(Boolean)
                return
            }

            const rows = Array.from(
                tbody.querySelectorAll(
                    ':scope > tr[data-slot="data-table-row"][data-row-key]:not([data-disabled])',
                ),
            )
            this.pageRowKeys = rows.map((row) => String(row.dataset.rowKey ?? '')).filter(Boolean)
        },

        discoverColumns(loadPersisted = false) {
            const scope = rootEl || this.$root || this.$el
            const thead = this.$refs.thead || scope?.querySelector('thead')
            if (!thead) {
                allColumnKeys = []
                columnMeta = {}
                defaultOrder = []
                defaultHidden = []
                this.columnOrder = []
                return
            }

            const headers = Array.from(thead.querySelectorAll('th[data-column]'))
            const keys = []
            const meta = {}
            const movableOrder = []
            const initialHidden = []

            for (const th of headers) {
                const key = String(th.dataset.column ?? '').trim()
                if (!key) continue
                keys.push(key)

                const isPinned = th.hasAttribute('data-pin')
                const isHideable = th.hasAttribute('data-hideable')
                const isDefaultHidden = th.hasAttribute('data-default-hidden')
                const label =
                    String(th.dataset.columnLabel ?? '').trim() ||
                    String(th.textContent ?? '').trim() ||
                    key

                if (isDefaultHidden) {
                    initialHidden.push(key)
                }

                if (!isPinned) {
                    movableOrder.push(key)
                    meta[key] = { key, label, hideable: isHideable, hidden: isDefaultHidden }
                }
            }

            allColumnKeys = keys
            columnMeta = meta
            defaultOrder = movableOrder
            defaultHidden = initialHidden

            if (loadPersisted) {
                const hideableSet = new Set(
                    Object.values(meta)
                        .filter((col) => col.hideable)
                        .map((col) => col.key),
                )
                const stored = readStoredLayout(persistKey)
                this.hiddenColumns =
                    stored?.hidden != null
                        ? stored.hidden.filter((key) => hideableSet.has(key))
                        : [...defaultHidden]
                this.columnOrder = mergeColumnOrder(stored?.order, defaultOrder)
            } else {
                this.columnOrder = mergeColumnOrder(this.columnOrder, defaultOrder)
            }
        },

        applyColumnLayout() {
            this.syncColumnOrder()
            this.syncColumns()
        },

        syncColumnOrder() {
            const scope = rootEl || this.$root || this.$el
            if (!scope || this.columnOrder.length < 2) return

            const rows = []
            const theadRow = (this.$refs.thead || scope.querySelector('thead'))?.querySelector('tr')
            if (theadRow) rows.push(theadRow)

            const tbody = this.$refs.tbody || scope.querySelector('tbody')
            if (tbody) {
                for (const tr of tbody.querySelectorAll(
                    ':scope > tr[data-slot="data-table-row"]:not([data-skeleton])',
                )) {
                    rows.push(tr)
                }
            }

            for (const row of rows) {
                const cells = Array.from(row.children)
                const movableByKey = new Map()
                const currentMovableKeys = []
                let endAnchor = null

                for (const cell of cells) {
                    if (cell.getAttribute('data-pin') === 'end' && endAnchor === null) {
                        endAnchor = cell
                        continue
                    }
                    const key = cell.dataset?.column
                    if (key && !cell.hasAttribute('data-pin') && columnMeta[key]) {
                        movableByKey.set(key, cell)
                        currentMovableKeys.push(key)
                    }
                }

                if (movableByKey.size < 2) continue

                const desired = this.columnOrder.filter((key) => movableByKey.has(key))
                const alreadyOrdered =
                    desired.length === currentMovableKeys.length &&
                    desired.every((key, idx) => currentMovableKeys[idx] === key)

                if (alreadyOrdered) continue

                for (const key of desired) {
                    const cell = movableByKey.get(key)
                    if (!cell) continue
                    if (endAnchor) {
                        row.insertBefore(cell, endAnchor)
                    } else {
                        row.appendChild(cell)
                    }
                }
            }
        },

        syncColumns() {
            const scope = rootEl || this.$root || this.$el
            if (!scope) return
            const hiddenSet = new Set(this.hiddenColumns)
            const elements = scope.querySelectorAll('th[data-column], td[data-column]')
            for (const el of elements) {
                const key = el.dataset.column
                if (key && hiddenSet.has(key)) {
                    el.setAttribute('data-column-hidden', '')
                } else {
                    el.removeAttribute('data-column-hidden')
                }
            }
        },

        isColumnVisible(key) {
            return !this.hiddenColumns.includes(String(key))
        },

        isColumnToggleDisabled(key) {
            const k = String(key)
            if (columnMeta[k] && !columnMeta[k].hideable) {
                return true
            }
            if (minVisibleColumns <= 0 || !this.isColumnVisible(k)) {
                return false
            }
            const visibleCount = allColumnKeys.filter(
                (colKey) => !this.hiddenColumns.includes(colKey),
            ).length
            return visibleCount <= minVisibleColumns
        },

        toggleColumn(key) {
            const k = String(key)
            if (this.isColumnToggleDisabled(k)) {
                return
            }
            this.hiddenColumns = toggleListValue(this.hiddenColumns, k, { stringify: true })
            writeStoredLayout(persistKey, this.hiddenColumns, this.columnOrder)
            this.syncColumns()
            this.onScroll()
        },

        reorderColumn(sourceKey, targetKey, side = 'before') {
            const src = String(sourceKey ?? '')
            const tgt = String(targetKey ?? '')
            if (!src || !tgt || src === tgt) return

            const next = [...this.columnOrder]
            const fromIdx = next.indexOf(src)
            if (fromIdx === -1) return
            next.splice(fromIdx, 1)

            const toIdx = next.indexOf(tgt)
            if (toIdx === -1) return
            const insertIdx = side === 'after' ? toIdx + 1 : toIdx
            next.splice(insertIdx, 0, src)

            this.columnOrder = next
            writeStoredLayout(persistKey, this.hiddenColumns, this.columnOrder)
            this.applyColumnLayout()
            this.onScroll()
        },

        moveColumn(key, delta) {
            const k = String(key ?? '')
            const idx = this.columnOrder.indexOf(k)
            if (idx === -1) return
            const targetIdx = idx + delta
            if (targetIdx < 0 || targetIdx >= this.columnOrder.length) return

            const next = [...this.columnOrder]
            const [item] = next.splice(idx, 1)
            next.splice(targetIdx, 0, item)
            this.columnOrder = next
            writeStoredLayout(persistKey, this.hiddenColumns, this.columnOrder)
            this.applyColumnLayout()
            this.onScroll()
        },

        onColumnDragStart(event, key) {
            if (event?.target?.tagName === 'INPUT') {
                event.preventDefault()
                return
            }
            this.draggingColumn = String(key)
            if (event?.dataTransfer) {
                event.dataTransfer.effectAllowed = 'move'
                try {
                    event.dataTransfer.setData('text/plain', String(key))
                } catch {
                    // Ignore restricted dataTransfer environments.
                }
            }
        },

        onColumnDragOver(event, key) {
            const targetKey = String(key)
            if (!this.draggingColumn || this.draggingColumn === targetKey) {
                this.dragOverColumn = null
                this.dragOverSide = null
                return
            }
            if (event?.dataTransfer) {
                event.dataTransfer.dropEffect = 'move'
            }
            const rect = event?.currentTarget?.getBoundingClientRect?.()
            const side =
                rect &&
                typeof event?.clientY === 'number' &&
                event.clientY > rect.top + rect.height / 2
                    ? 'after'
                    : 'before'
            this.dragOverColumn = targetKey
            this.dragOverSide = side
        },

        onColumnDragLeave(key) {
            if (this.dragOverColumn === String(key)) {
                this.dragOverColumn = null
                this.dragOverSide = null
            }
        },

        onColumnDrop(event, key) {
            const sourceKey =
                this.draggingColumn || event?.dataTransfer?.getData?.('text/plain') || null
            const targetKey = String(key)
            const side = this.dragOverSide === 'after' ? 'after' : 'before'
            this.onColumnDragEnd()
            if (sourceKey && sourceKey !== targetKey) {
                this.reorderColumn(sourceKey, targetKey, side)
            }
        },

        onColumnDragEnd() {
            this.draggingColumn = null
            this.dragOverColumn = null
            this.dragOverSide = null
        },

        onColumnHandleKeydown(event, key) {
            if (event.key === 'ArrowUp') {
                event.preventDefault()
                this.moveColumn(key, -1)
            } else if (event.key === 'ArrowDown') {
                event.preventDefault()
                this.moveColumn(key, 1)
            }
        },

        resetColumns() {
            this.hiddenColumns = [...defaultHidden]
            this.columnOrder = [...defaultOrder]
            clearStoredLayout(persistKey)
            this.applyColumnLayout()
            this.onScroll()
        },

        captureShift(event) {
            pendingShift = Boolean(event?.shiftKey)
        },

        consumeShift() {
            const shift = pendingShift
            pendingShift = false
            return shift
        },

        isRowSelected(key) {
            return hasValue(this.selected, key)
        },

        toggleRow(key, shift = false) {
            const k = String(key)
            if (!k) return

            const current = normalizeList(this.selected)
            const wasSelected = current.includes(k)
            let next

            if (shift && this.lastSelectedKey !== null) {
                const fromIdx = this.pageRowKeys.indexOf(this.lastSelectedKey)
                const toIdx = this.pageRowKeys.indexOf(k)
                if (fromIdx !== -1 && toIdx !== -1) {
                    const [start, end] = fromIdx <= toIdx ? [fromIdx, toIdx] : [toIdx, fromIdx]
                    const range = this.pageRowKeys.slice(start, end + 1)
                    if (wasSelected) {
                        const rangeSet = new Set(range)
                        next = current.filter((item) => !rangeSet.has(item))
                    } else {
                        next = Array.from(new Set([...current, ...range]))
                    }
                }
            }

            if (!next) {
                next = toggleListValue(current, k, { stringify: true })
            }

            this.lastSelectedKey = k
            this.selected = next
            this.$dispatch('selection-change', { selected: this.selected })
        },

        togglePageSelection() {
            if (this.pageRowKeys.length === 0) return
            const current = normalizeList(this.selected)
            if (this.allPageSelected) {
                const pageSet = new Set(this.pageRowKeys)
                this.selected = current.filter((k) => !pageSet.has(k))
            } else {
                this.selected = Array.from(new Set([...current, ...this.pageRowKeys]))
            }
            this.lastSelectedKey = null
            this.$dispatch('selection-change', { selected: this.selected })
        },

        selectPageSelection() {
            if (this.pageRowKeys.length === 0) return
            const current = normalizeList(this.selected)
            this.selected = Array.from(new Set([...current, ...this.pageRowKeys]))
            this.lastSelectedKey = null
            this.$dispatch('selection-change', { selected: this.selected })
        },

        clearSelection() {
            this.selected = []
            this.lastSelectedKey = null
            this.$dispatch('selection-change', { selected: [] })
        },

        onWindowEscape(event) {
            if (event?.defaultPrevented) return
            if (!Array.isArray(this.selected) || this.selected.length === 0) return
            if (typeof document !== 'undefined') {
                if (isEditableElement(document.activeElement)) return
                if (document.querySelector('dialog[open], [popover]:popover-open')) return
            }
            this.clearSelection()
        },

        _syncScrollEdges() {
            const el = this.$refs.scroll
            if (!el) {
                this.scrolledStart = false
                this.scrolledEnd = false
                return
            }
            const maxX = Math.max(0, el.scrollWidth - el.clientWidth)
            const scrolledX = Math.abs(el.scrollLeft)
            this.scrolledStart = scrolledX > 1
            this.scrolledEnd = scrolledX < maxX - 1
        },

        onScroll() {
            if (scrollRaf !== null) return
            scrollRaf = requestAnimationFrame(() => {
                scrollRaf = null
                if (!destroyed) this._syncScrollEdges()
            })
        },

        onRowClick(event, href, navigate = false) {
            if (!href || event?.defaultPrevented) return
            const target = event?.target
            if (target?.closest && target.closest(INTERACTIVE_ROW_SELECTOR)) {
                return
            }
            if (navigate && typeof window !== 'undefined' && window.Livewire?.navigate) {
                window.Livewire.navigate(href)
                return
            }
            if (typeof window !== 'undefined') {
                window.location.assign(href)
            }
        },
    }
}
