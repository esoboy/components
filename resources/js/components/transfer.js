import { focusElement } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'
import { isComposingEvent, matchesSearch, normalizeQuery } from '../core/search.js'

export function uiTransfer(config = {}) {
    const initial = Array.isArray(config.value) ? config.value.map((v) => String(v)) : []
    const items = (config.items ?? []).map((item) => ({
        value: String(item.value),
        label: String(item.label),
        disabled: Boolean(item.disabled),
    }))

    return {
        items,
        value: [...initial],
        sourceChecked: [],
        targetChecked: [],
        sourceQuery: '',
        targetQuery: '',
        required: Boolean(config.required),
        _validator: null,

        init() {
            this._validator = bindStepValidation(this.$el, {
                required: this.required,
                isEmpty: () => !Array.isArray(this.value) || this.value.length === 0,
            })
            this.$watch('value', () => {
                if (Array.isArray(this.value) && this.value.length > 0) this._validator?.clear()
            })
        },

        destroy() {
            this._validator?.destroy()
        },

        isInTarget(val) {
            const key = String(val)
            return Array.isArray(this.value) && this.value.includes(key)
        },

        hasQuery(pane) {
            return normalizeQuery(pane === 'source' ? this.sourceQuery : this.targetQuery) !== ''
        },

        clearQuery(pane) {
            if (pane === 'source') {
                this.sourceQuery = ''
                if (this.$refs.sourceSearch) focusElement(this.$refs.sourceSearch)
            } else {
                this.targetQuery = ''
                if (this.$refs.targetSearch) focusElement(this.$refs.targetSearch)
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
            const key = String(val)
            return (pane === 'source' ? this.sourceChecked : this.targetChecked).includes(key)
        },

        toggleCheck(pane, val, disabled) {
            if (disabled) return
            const key = String(val)
            const listKey = pane === 'source' ? 'sourceChecked' : 'targetChecked'
            if (this[listKey].includes(key)) {
                this[listKey] = this[listKey].filter((v) => v !== key)
            } else {
                this[listKey] = [...this[listKey], key]
            }
        },

        isAllChecked(pane) {
            const candidates = this.enabledVisibleValues(pane)
            if (!candidates.length) return false
            const checked = pane === 'source' ? this.sourceChecked : this.targetChecked
            return candidates.every((v) => checked.includes(v))
        },

        toggleAll(pane) {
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
            if (!this.sourceChecked.length) return
            const set = new Set([
                ...(Array.isArray(this.value) ? this.value : []),
                ...this.sourceChecked,
            ])
            this.value = Array.from(set)
            this.sourceChecked = []
            this.$dispatch('change', { value: this.value })
        },

        moveToSource() {
            if (!this.targetChecked.length) return
            const toRemove = new Set(this.targetChecked)
            this.value = (Array.isArray(this.value) ? this.value : []).filter(
                (v) => !toRemove.has(v),
            )
            this.targetChecked = []
            this.$dispatch('change', { value: this.value })
        },
    }
}
