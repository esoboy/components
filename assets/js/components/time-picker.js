import {
    focusTimeUnit,
    handleTimeColumnKeydown,
    pad,
    parseTimePart,
    resolveTimeColumnList,
    scrollTimeColumn,
    scrollTimeColumns,
} from '../core/datetime.js'
import { createDisabledResolver, focusElement } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'

export function uiTimePicker({
    value = '',
    withSeconds = false,
    disabled = false,
    required = false,
} = {}) {
    const initial = typeof value === 'string' ? value : ''
    const popover = uiPopover()
    const disabledState = createDisabledResolver(disabled)
    let validator = null
    let destroyed = false

    const initialParts = parseTimePart(initial, withSeconds) ?? {
        hour: '00',
        minute: '00',
        second: '00',
    }

    return {
        ...popover,
        value: initial,
        withSeconds: Boolean(withSeconds),
        disabled: Boolean(disabled),
        required: Boolean(required),
        hour: initialParts.hour,
        minute: initialParts.minute,
        second: initialParts.second,
        panelMounted: false,

        init() {
            disabledState.init(this.$root)
            popover.init.call(this)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => !this.hasValue,
                focusTarget: () => this.$refs.trigger,
            })
            this.$nextTick(() => {
                if (!destroyed) this.syncParts(this.value)
            })
            this.$watch('value', (next) => {
                if (!destroyed) this.syncParts(next)
            })
            this.$watch('open', (isOpen) => {
                if (destroyed || !isOpen) return
                this.panelMounted = true
                this.syncParts(this.value)
                this.$nextTick(() => {
                    if (!destroyed) this.scrollToSelected(true)
                })
            })
        },

        _isDisabled() {
            return disabledState.check(this.$root)
        },

        onTimeColumnClick(unit, event) {
            const btn = event.target?.closest?.('[data-slot="time-option"]')
            if (btn) this.pick(unit, Number(btn.dataset.value))
        },

        get hasValue() {
            return parseTimePart(this.value, this.withSeconds) !== null
        },

        get units() {
            return this.withSeconds ? ['hour', 'minute', 'second'] : ['hour', 'minute']
        },

        formatValue() {
            return this.withSeconds
                ? `${this.hour}:${this.minute}:${this.second}`
                : `${this.hour}:${this.minute}`
        },

        syncParts(str) {
            const parsed = parseTimePart(str, this.withSeconds)
            if (parsed) {
                this.hour = parsed.hour
                this.minute = parsed.minute
                this.second = parsed.second
            } else {
                this.hour = '00'
                this.minute = '00'
                this.second = '00'
            }
        },

        scrollToSelected(instant = true) {
            scrollTimeColumns(this, this.units, instant)
        },

        focusUnit(unit) {
            focusTimeUnit(this, unit)
        },

        openPanel() {
            if (this._isDisabled()) return
            this.panelMounted = true
            this.syncParts(this.value)
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                if (destroyed || !this.open) return
                const list = resolveTimeColumnList(this, 'hour')
                const active =
                    list?.querySelector(`[data-slot="time-option"][data-value="${this.hour}"]`) ??
                    list?.querySelector('[data-slot="time-option"]')
                focusElement(active ?? this.$refs.panel)
            })
        },

        togglePanel() {
            this.open ? this.hide(true) : this.openPanel()
        },

        pick(unit, num) {
            if (this._isDisabled() || !['hour', 'minute', 'second'].includes(unit)) return
            const max = unit === 'hour' ? 23 : 59
            const clamped = Math.min(max, Math.max(0, Number(num) || 0))
            this[unit] = pad(clamped)
            this.value = this.formatValue()
            this.$dispatch('change', { value: this.value })
            this.$nextTick(() => {
                if (destroyed) return
                const list = resolveTimeColumnList(this, unit)
                const opt = list?.querySelector(
                    `[data-slot="time-option"][data-value="${this[unit]}"]`,
                )
                scrollTimeColumn(list, opt, false)
            })
        },

        selectNow() {
            if (this._isDisabled()) return
            const now = new Date()
            this.hour = pad(now.getHours())
            this.minute = pad(now.getMinutes())
            this.second = this.withSeconds ? pad(now.getSeconds()) : '00'
            this.value = this.formatValue()
            this.$dispatch('change', { value: this.value })
            this.$nextTick(() => {
                if (!destroyed) this.scrollToSelected(false)
            })
        },

        clear() {
            if (this._isDisabled()) return
            this.value = ''
            this.syncParts('')
            this.$dispatch('change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (isPickerTriggerKey(event)) {
                event.preventDefault()
                this.openPanel()
            }
        },

        onPanelKeydown(event) {
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.hide(true)
                return
            }
            handleTimeColumnKeydown(this, event, this.units)
        },

        destroy() {
            destroyed = true
            validator?.destroy()
            popover.destroy.call(this)
        },
    }
}
