import { createDisabledResolver, createOptionsDataObserver } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import {
    clearSearchQuery,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
} from '../core/search.js'
import { hasValue, normalizeList, toggleListValue } from '../core/value.js'

export function uiTransfer(config = {}) {
    const mapItems = (raw) =>
        (Array.isArray(raw) ? raw : []).map((item) => ({
            value: String(item.value),
            label: String(item.label),
            disabled: Boolean(item.disabled),
        }))
    const initial = normalizeList(config.value)
    const items = mapItems(config.items)
    const disabledState = createDisabledResolver(config.disabled)
    let destroyed = false
    let optionsObserver = null

    return {
        items,
        value: [...initial],
        sourceChecked: [],
        targetChecked: [],
        sourceQuery: '',
        targetQuery: '',
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        _validator: null,

        _applyItems(parsed) {
            if (!Array.isArray(parsed)) return
            const next = mapItems(parsed)
            this.items = next
            const valid = new Set(next.map((item) => item.value))
            this.sourceChecked = this.sourceChecked.filter((v) => valid.has(v))
            this.targetChecked = this.targetChecked.filter((v) => valid.has(v))
        },

        _syncOptionsFromDom() {
            if (optionsObserver) {
                optionsObserver.sync()
                return
            }
            const raw = this.$refs?.optionsData?.textContent?.trim()
            if (!raw) return
            try {
                this._applyItems(JSON.parse(raw))
            } catch {}
        },

        init() {
            disabledState.init(this.$root)
            optionsObserver = createOptionsDataObserver(
                () => this.$refs?.optionsData,
                (parsed) => {
                    if (!destroyed) this._applyItems(parsed)
                },
            )
            optionsObserver.sync()
            optionsObserver.start()
            this._validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !Array.isArray(this.value) || this.value.length === 0,
            })
        },

        destroy() {
            destroyed = true
            optionsObserver?.stop()
            optionsObserver = null
            this._validator?.destroy()
        },

        _isDisabled() {
            return disabledState.check(this.$root)
        },

        isInTarget(val) {
            return hasValue(this.value, val)
        },

        hasQuery(pane) {
            return normalizeQuery(pane === 'source' ? this.sourceQuery : this.targetQuery) !== ''
        },

        clearQuery(pane) {
            if (pane === 'source') {
                clearSearchQuery(this, 'sourceQuery', this.$refs.sourceSearch)
            } else {
                clearSearchQuery(this, 'targetQuery', this.$refs.targetSearch)
            }
        },

        onSearchKeydown(pane, event) {
            if (isComposingEvent(event)) return
            if (event.key === 'Enter') {
                event.preventDefault()
            } else if (event.key === 'Escape' && this.hasQuery(pane)) {
                event.preventDefault()
                event.stopPropagation()
                this.clearQuery(pane)
            }
        },

        matchesQuery(pane, label) {
            const q = pane === 'source' ? this.sourceQuery : this.targetQuery
            return matchesSearch(label, q)
        },

        visibleValues(pane) {
            return this.items
                .filter((item) => {
                    const inTarget = this.isInTarget(item.value)
                    if (pane === 'source' ? inTarget : !inTarget) return false
                    return this.matchesQuery(pane, item.label)
                })
                .map((item) => item.value)
        },

        enabledVisibleValues(pane) {
            return this.items
                .filter((item) => {
                    if (item.disabled) return false
                    const inTarget = this.isInTarget(item.value)
                    if (pane === 'source' ? inTarget : !inTarget) return false
                    return this.matchesQuery(pane, item.label)
                })
                .map((item) => item.value)
        },

        paneCount(pane) {
            return this.visibleValues(pane).length
        },

        isChecked(pane, val) {
            const list = pane === 'source' ? this.sourceChecked : this.targetChecked
            return hasValue(list, val)
        },

        toggleCheck(pane, val, disabled) {
            if (this._isDisabled() || disabled) return
            const listKey = pane === 'source' ? 'sourceChecked' : 'targetChecked'
            this[listKey] = toggleListValue(this[listKey], val, { stringify: true })
        },

        isAllChecked(pane) {
            const candidates = this.enabledVisibleValues(pane)
            if (!candidates.length) return false
            const checked = pane === 'source' ? this.sourceChecked : this.targetChecked
            return candidates.every((v) => checked.includes(v))
        },

        toggleAll(pane) {
            if (this._isDisabled()) return
            const candidates = this.enabledVisibleValues(pane)
            const listKey = pane === 'source' ? 'sourceChecked' : 'targetChecked'
            if (this.isAllChecked(pane)) {
                this[listKey] = this[listKey].filter((v) => !candidates.includes(v))
            } else {
                const set = new Set([...this[listKey], ...candidates])
                this[listKey] = Array.from(set)
            }
        },

        moveToTarget() {
            if (this._isDisabled() || !this.sourceChecked.length) return
            const set = new Set([...normalizeList(this.value), ...this.sourceChecked])
            this.value = Array.from(set)
            this.sourceChecked = []
            this.$dispatch('change', { value: this.value })
        },

        moveToSource() {
            if (this._isDisabled() || !this.targetChecked.length) return
            const toRemove = new Set(this.targetChecked)
            this.value = normalizeList(this.value).filter((v) => !toRemove.has(v))
            this.targetChecked = []
            this.$dispatch('change', { value: this.value })
        },
    }
}
