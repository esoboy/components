import { focusElement } from '../core/dom.js'
import {
    createDebouncedEmitter,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    observeListMutations,
} from '../core/search.js'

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

    return {
        query: '',
        sortBy: config.sortBy ?? '',
        sortDirection: config.sortDirection === 'desc' ? 'desc' : 'asc',
        remote: Boolean(config.remote),
        debounceMs: Number(config.debounce ?? 250),
        selected: Array.isArray(config.selected) ? config.selected.map((v) => String(v)) : [],
        hiddenColumns: [...defaultHidden],
        totalRowCount: Number(config.rowCount ?? 0),
        visibleRowCount: Number(config.rowCount ?? 0),
        selectedTemplate: String(config.selectedTemplate ?? ':count'),
        totalTemplate: String(config.totalTemplate ?? ':count'),
        filteredTemplate: String(config.filteredTemplate ?? ':visible / :total'),

        init() {
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term }),
                this.debounceMs,
            )

            this.$nextTick(() => {
                this._applyFiltersAndSort()
                if (this.$refs.tbody) {
                    cleanupObserver = observeListMutations(this.$refs.tbody, () => {
                        if (!mutating) this._applyFiltersAndSort()
                    })
                }
                this.$watch('query', (term) => {
                    if (this.remote) {
                        emitter?.schedule(term)
                        return
                    }
                    this._applyFiltersAndSort()
                })
            })
        },

        destroy() {
            emitter?.cancel()
            cleanupObserver()
        },

        get hasQuery() {
            return normalizeQuery(this.query) !== ''
        },

        get selectedCountText() {
            return this.selectedTemplate.replace(':count', String(this.selected.length))
        },

        get summaryText() {
            if (!this.remote && this.hasQuery && this.visibleRowCount !== this.totalRowCount) {
                return this.filteredTemplate
                    .replace(':visible', String(this.visibleRowCount))
                    .replace(':total', String(this.totalRowCount))
            }
            const raw = this.totalTemplate
            if (raw.includes('|')) {
                const parts = raw.split('|')
                const picked = this.totalRowCount === 1 ? parts[0] : (parts[1] ?? parts[0])
                return picked
                    .replace(/^\{[^}]+\}\s*|^\[[^\]]+\]\s*/, '')
                    .replace(':count', String(this.totalRowCount))
            }
            return raw.replace(':count', String(this.totalRowCount))
        },

        sortState(key) {
            return this.sortBy === String(key) ? this.sortDirection : 'none'
        },

        clearQuery() {
            this.query = ''
            if (this.$refs.search) focusElement(this.$refs.search)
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
            return Array.from(body.querySelectorAll('tr[data-slot="data-table-row"]'))
        },

        _visibleRowKeys() {
            return this._rows()
                .filter(
                    (row) => !row.hasAttribute('data-hidden') && !row.hasAttribute('data-disabled'),
                )
                .map((row) => String(row.dataset.rowKey ?? ''))
                .filter(Boolean)
        },

        onSearchInput() {
            if (this.remote) {
                emitter?.schedule(this.query)
                return
            }
            this._applyFiltersAndSort()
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

            if (!this.remote && this.sortBy) {
                const colKey = this.sortBy
                const dir = this.sortDirection === 'desc' ? -1 : 1
                const sorted = [...rows].sort((a, b) => {
                    const aCell = a.querySelector(`[data-column-key="${CSS.escape(colKey)}"]`)
                    const bCell = b.querySelector(`[data-column-key="${CSS.escape(colKey)}"]`)
                    const av = aCell?.dataset.sortValue ?? aCell?.textContent?.trim() ?? ''
                    const bv = bCell?.dataset.sortValue ?? bCell?.textContent?.trim() ?? ''
                    const an = Number(av)
                    const bn = Number(bv)
                    if (av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)) {
                        return (an - bn) * dir
                    }
                    return String(av).localeCompare(String(bv)) * dir
                })
                const orderChanged = sorted.some((row, i) => rows[i] !== row)
                if (orderChanged) {
                    const emptyRow = body.querySelector('tr[data-slot="data-table-empty-row"]')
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
            const k = String(key)
            if (this.hiddenColumns.includes(k)) {
                this.hiddenColumns = this.hiddenColumns.filter((c) => c !== k)
            } else {
                this.hiddenColumns = [...this.hiddenColumns, k]
            }
        },

        resetColumns() {
            this.hiddenColumns = [...defaultHidden]
        },

        isRowSelected(key) {
            return Array.isArray(this.selected) && this.selected.includes(String(key))
        },

        toggleRow(key) {
            const k = String(key)
            if (this.isRowSelected(k)) {
                this.selected = this.selected.filter((v) => v !== k)
            } else {
                this.selected = [...this.selected, k]
            }
            this.$dispatch('selection-change', { selected: this.selected })
        },

        get allVisibleSelected() {
            const sel = this.selected
            void this.visibleRowCount
            const keys = this._visibleRowKeys()
            return keys.length > 0 && keys.every((k) => sel.includes(k))
        },

        get someVisibleSelected() {
            const sel = this.selected
            void this.visibleRowCount
            const keys = this._visibleRowKeys()
            if (!keys.length) return false
            const count = keys.filter((k) => sel.includes(k)).length
            return count > 0 && count < keys.length
        },

        toggleAllVisible() {
            const keys = this._visibleRowKeys()
            if (this.allVisibleSelected) {
                this.selected = this.selected.filter((k) => !keys.includes(k))
            } else {
                this.selected = Array.from(new Set([...this.selected, ...keys]))
            }
            this.$dispatch('selection-change', { selected: this.selected })
        },

        clearSelection() {
            this.selected = []
            this.$dispatch('selection-change', { selected: [] })
        },
    }
}
