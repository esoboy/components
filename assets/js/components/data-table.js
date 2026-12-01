import {
    clearSearchQuery,
    createDebouncedEmitter,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    observeListMutations,
} from '../core/search.js'
import { hasValue, normalizeList, toggleListValue } from '../core/value.js'

function escapeAttrValue(value) {
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
        return CSS.escape(value)
    }
    return String(value).replace(/["\\]/g, '\\$&')
}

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

export function uiDataTable(config = {}) {
    const allColumns = (config.columns ?? []).map((c) => ({
        key: String(c.key),
        hidden: Boolean(c.hidden),
        hideable: c.hideable !== false,
    }))
    const defaultHidden = allColumns.filter((c) => c.hidden).map((c) => c.key)
    let emitter = null
    let cleanupObserver = () => {}
    let mutating = false
    let destroyed = false

    return {
        query: '',
        sortBy: config.sortBy ?? '',
        sortDirection: config.sortDirection === 'desc' ? 'desc' : 'asc',
        remote: Boolean(config.remote),
        debounceMs: Number(config.debounce ?? 250),
        selected: normalizeList(config.selected),
        hiddenColumns: [...defaultHidden],
        totalRowCount: Number(config.rowCount ?? 0),
        visibleRowCount: Number(config.rowCount ?? 0),
        visibleRowSignature: '',
        selectedTemplate: String(config.selectedTemplate ?? ':count'),
        totalTemplate: String(config.totalTemplate ?? ':count'),
        filteredTemplate: String(config.filteredTemplate ?? ':visible / :total'),

        init() {
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term }),
                this.debounceMs,
            )

            this.$nextTick(() => {
                if (destroyed) return
                this._applyFiltersAndSort()
                if (this.$refs.tbody) {
                    cleanupObserver = observeListMutations(this.$refs.tbody, () => {
                        if (!destroyed && !mutating) this._applyFiltersAndSort()
                    })
                }
                this.$watch('query', () => {
                    this.onSearchInput()
                })
            })
        },

        destroy() {
            destroyed = true
            emitter?.cancel()
            cleanupObserver()
        },

        get hasQuery() {
            return normalizeQuery(this.query) !== ''
        },

        get selectedCountText() {
            const count = Array.isArray(this.selected) ? this.selected.length : 0
            return resolvePluralTemplate(this.selectedTemplate, count)
        },

        get summaryText() {
            if (!this.remote && this.hasQuery && this.visibleRowCount !== this.totalRowCount) {
                return this.filteredTemplate
                    .replace(':visible', String(this.visibleRowCount))
                    .replace(':total', String(this.totalRowCount))
            }
            return resolvePluralTemplate(this.totalTemplate, this.totalRowCount)
        },

        sortState(key) {
            return this.sortBy === String(key) ? this.sortDirection : 'none'
        },

        onSearchInput() {
            if (this.remote) {
                emitter?.schedule(this.query)
                return
            }
            this._applyFiltersAndSort()
        },

        clearQuery() {
            clearSearchQuery(this)
        },

        onSearchKeydown(event) {
            if (isComposingEvent(event)) return
            if (event.key === 'Enter') {
                event.preventDefault()
            } else if (event.key === 'Escape' && this.hasQuery) {
                event.preventDefault()
                event.stopPropagation()
                this.clearQuery()
            }
        },

        _rows() {
            const body = this.$refs.tbody
            if (!body) return []
            return Array.from(body.querySelectorAll(':scope > tr[data-slot="data-table-row"]'))
        },

        _visibleRowKeys() {
            return this._rows()
                .filter(
                    (row) => !row.hasAttribute('data-hidden') && !row.hasAttribute('data-disabled'),
                )
                .map((row) => String(row.dataset.rowKey ?? ''))
                .filter(Boolean)
        },

        toggleSort(key) {
            const k = String(key)
            if (this.sortBy === k) {
                this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc'
            } else {
                this.sortBy = k
                this.sortDirection = 'asc'
            }

            if (this.remote) {
                this.$dispatch('sort', { key: this.sortBy, direction: this.sortDirection })
                return
            }
            this._applyFiltersAndSort()
        },

        _applyFiltersAndSort() {
            const body = this.$refs.tbody
            if (!body) return
            const rows = this._rows()
            const q = normalizeQuery(this.query)
            this.totalRowCount = rows.length

            let visible = 0
            for (const row of rows) {
                const text = row.dataset.searchText || row.textContent || ''
                const match = this.remote || !q || matchesSearch(text, this.query)
                if (match) {
                    row.removeAttribute('data-hidden')
                    visible += 1
                } else {
                    row.setAttribute('data-hidden', '')
                }
            }
            this.visibleRowCount = visible
            this.visibleRowSignature = this._visibleRowKeys().join('\0')

            if (!this.remote && this.sortBy) {
                const colSelector = `[data-column-key="${escapeAttrValue(this.sortBy)}"]`
                const dir = this.sortDirection === 'desc' ? -1 : 1
                const sorted = [...rows].sort((a, b) => {
                    const aCell = a.querySelector(colSelector)
                    const bCell = b.querySelector(colSelector)
                    const av = String(aCell?.dataset.sortValue ?? aCell?.textContent ?? '').trim()
                    const bv = String(bCell?.dataset.sortValue ?? bCell?.textContent ?? '').trim()
                    const an = Number(av)
                    const bn = Number(bv)
                    if (av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)) {
                        return (an - bn) * dir
                    }
                    return av.localeCompare(bv) * dir
                })
                const orderChanged = sorted.some((row, i) => rows[i] !== row)
                if (orderChanged) {
                    const emptyRow = body.querySelector(
                        ':scope > tr[data-slot="data-table-empty-row"]',
                    )
                    mutating = true
                    try {
                        for (const row of sorted) {
                            if (emptyRow) {
                                body.insertBefore(row, emptyRow)
                            } else {
                                body.appendChild(row)
                            }
                        }
                    } finally {
                        queueMicrotask(() => {
                            mutating = false
                        })
                    }
                }
            }
        },

        isColumnVisible(key) {
            return !this.hiddenColumns.includes(String(key))
        },

        toggleColumn(key) {
            this.hiddenColumns = toggleListValue(this.hiddenColumns, key, { stringify: true })
        },

        resetColumns() {
            this.hiddenColumns = [...defaultHidden]
        },

        isRowSelected(key) {
            return hasValue(this.selected, key)
        },

        toggleRow(key) {
            this.selected = toggleListValue(normalizeList(this.selected), key, { stringify: true })
            this.$dispatch('selection-change', { selected: this.selected })
        },

        get allVisibleSelected() {
            const sel = normalizeList(this.selected)
            void this.visibleRowSignature
            const keys = this._visibleRowKeys()
            return keys.length > 0 && keys.every((k) => sel.includes(k))
        },

        get someVisibleSelected() {
            const sel = normalizeList(this.selected)
            void this.visibleRowSignature
            const keys = this._visibleRowKeys()
            if (!keys.length) return false
            const count = keys.filter((k) => sel.includes(k)).length
            return count > 0 && count < keys.length
        },

        toggleAllVisible() {
            const current = normalizeList(this.selected)
            const keys = this._visibleRowKeys()
            if (this.allVisibleSelected) {
                this.selected = current.filter((k) => !keys.includes(k))
            } else {
                this.selected = Array.from(new Set([...current, ...keys]))
            }
            this.$dispatch('selection-change', { selected: this.selected })
        },

        clearSelection() {
            this.selected = []
            this.$dispatch('selection-change', { selected: [] })
        },
    }
}
