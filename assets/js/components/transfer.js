import { createDisabledResolver, createOptionsDataObserver } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import {
    clearSearchQuery,
    isComposingEvent,
    normalizeQuery,
    searchMatcher,
} from '../core/search.js'
import { normalizeList, syncKeys, toggleListValue } from '../core/value.js'

export function uiTransfer(config = {}) {
    const mapItems = (raw) =>
        (Array.isArray(raw) ? raw : []).map((item) => ({
            value: String(item.value),
            label: String(item.label),
            disabled: Boolean(item.disabled),
        }))
    const initial = normalizeList(config.value)
    let items = mapItems(config.items)
    let targets = new Set(initial)
    const disabledState = createDisabledResolver(config.disabled)
    let destroyed = false
    let optionsObserver = null

    function paneItems(pane, query) {
        const matches = searchMatcher(query)
        const visible = new Set()
        const enabled = new Set()
        for (const item of items) {
            if (targets.has(item.value) !== (pane === 'target') || !matches(item.label)) continue
            visible.add(item.value)
            if (!item.disabled) enabled.add(item.value)
        }
        return { visible, enabled }
    }

    return {
        items,
        value: initial,
        targetKeys: targets,
        sourcePane: paneItems('source', ''),
        targetPane: paneItems('target', ''),
        sourceChecked: [],
        targetChecked: [],
        sourceCheckedKeys: new Set(),
        targetCheckedKeys: new Set(),
        sourceQuery: '',
        targetQuery: '',
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        _validator: null,

        _applyItems(parsed) {
            if (!Array.isArray(parsed)) return
            items = mapItems(parsed)
            this.items = items
            this._refreshPanes()
            const valid = new Set(items.map((item) => item.value))
            this.sourceChecked = this.sourceChecked.filter((v) => valid.has(v))
            this.targetChecked = this.targetChecked.filter((v) => valid.has(v))
        },

        init() {
            disabledState.init(this.$root)
            this.$watch('value', (value) => {
                targets = new Set(normalizeList(value))
                this.targetKeys = targets
                this._refreshPanes()
            })
            for (const pane of ['source', 'target']) {
                this.$watch(pane + 'Query', () => this._refreshPane(pane))
                this.$watch(pane + 'Checked', (checked) => {
                    syncKeys(this[pane + 'CheckedKeys'], new Set(checked))
                })
            }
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
            return this.targetKeys.has(String(val))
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

        _refreshPanes() {
            this._refreshPane('source')
            this._refreshPane('target')
        },

        _refreshPane(pane) {
            const state = this[pane + 'Pane']
            const next = paneItems(pane, this[pane + 'Query'])
            syncKeys(state.visible, next.visible)
            state.enabled = next.enabled
        },

        isVisible(pane, val) {
            return this[pane + 'Pane'].visible.has(String(val))
        },

        paneCount(pane) {
            return this[pane + 'Pane'].visible.size
        },

        isChecked(pane, val) {
            return this[pane + 'CheckedKeys'].has(String(val))
        },

        toggleCheck(pane, val, disabled) {
            if (this._isDisabled() || disabled) return
            const listKey = pane === 'source' ? 'sourceChecked' : 'targetChecked'
            this[listKey] = toggleListValue(this[listKey], val, { stringify: true })
        },

        isAllChecked(pane, checked = this[pane + 'CheckedKeys']) {
            const candidates = this[pane + 'Pane'].enabled
            if (!candidates.size || checked.size < candidates.size) return false
            for (const key of candidates) if (!checked.has(key)) return false
            return true
        },

        toggleAll(pane) {
            if (this._isDisabled()) return
            const candidates = this[pane + 'Pane'].enabled
            const listKey = pane + 'Checked'
            const checked = new Set(this[listKey])
            const clear = this.isAllChecked(pane, checked)
            for (const key of candidates) {
                if (clear) checked.delete(key)
                else checked.add(key)
            }
            this[listKey] = Array.from(checked)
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
