import {
    formatIsoDate,
    getTodayIso,
    handleTimeColumnKeydown,
    pad,
    parseIsoDate,
    parseTimePart,
    scrollTimeColumns,
} from '../core/datetime.js'
import { isDisabled } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { isPickerTriggerKey, uiPopover } from '../core/overlay.js'

export function uiCalendar({
    value = null,
    mode = 'single',
    min = null,
    max = null,
    weekStartsOn = 0,
    withTime = false,
    withSeconds = false,
    popover = false,
    disabled = false,
    required = false,
} = {}) {
    const now = new Date()

    const cloneInitial = (val) => {
        if (mode === 'multiple' || mode === 'range') {
            return Array.isArray(val) ? [...val] : []
        }
        return val ?? ''
    }

    const seedStr = Array.isArray(value) ? value[0] : value
    const seed = parseIsoDate(seedStr)
    const timeSeed = parseTimePart(seedStr, withSeconds) ?? {
        hour: '00',
        minute: '00',
        second: '00',
    }
    const overlay = popover ? uiPopover() : null
    let validator = null
    let destroyed = false

    return {
        ...(overlay ?? {}),
        value: cloneInitial(value),
        mode,
        min: min || null,
        max: max || null,
        weekStartsOn: Number(weekStartsOn) === 1 ? 1 : 0,
        withTime: Boolean(withTime),
        withSeconds: Boolean(withSeconds),
        disabled: Boolean(disabled),
        required: Boolean(required),
        viewYear: seed ? seed.year : now.getFullYear(),
        viewMonth: seed ? seed.month : now.getMonth(),
        hour: timeSeed.hour,
        minute: timeSeed.minute,
        second: timeSeed.second,

        get todayIso() {
            return getTodayIso()
        },

        get timeUnits() {
            return this.withSeconds ? ['hour', 'minute', 'second'] : ['hour', 'minute']
        },

        init() {
            overlay?.init.call(this)
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () =>
                    this.mode === 'range'
                        ? this.selectedList().length < 2
                        : this.selectedList().length === 0,
                focusTarget: () => this.$refs.trigger,
            })
            const syncFromValue = (next) => {
                const first = Array.isArray(next) ? next[0] : next
                const parsed = parseIsoDate(first)
                if (parsed) {
                    this.viewYear = parsed.year
                    this.viewMonth = parsed.month
                }
                if (this.withTime) {
                    const t = parseTimePart(typeof next === 'string' ? next : '', this.withSeconds)
                    this.hour = t ? t.hour : '00'
                    this.minute = t ? t.minute : '00'
                    this.second = t ? t.second : '00'
                }
            }
            this.$nextTick(() => {
                if (!destroyed) syncFromValue(this.value)
            })
            this.$watch('value', (next) => syncFromValue(next))
            if (overlay && this.withTime) {
                this.$watch('open', (isOpen) => {
                    if (isOpen) {
                        syncFromValue(this.value)
                        this.$nextTick(() => {
                            if (!destroyed) this.scrollTimeColumns(true)
                        })
                    }
                })
            }
        },

        _isDisabled() {
            return this.disabled || isDisabled(this.$root)
        },

        scrollTimeColumns(instant = true) {
            scrollTimeColumns(this, this.timeUnits, instant)
        },

        get days() {
            const today = getTodayIso()
            const firstOfMonth = new Date(this.viewYear, this.viewMonth, 1)
            const startOffset = (firstOfMonth.getDay() - this.weekStartsOn + 7) % 7
            const gridStart = new Date(this.viewYear, this.viewMonth, 1 - startOffset)
            const cells = []

            for (let i = 0; i < 42; i++) {
                const cellDate = new Date(
                    gridStart.getFullYear(),
                    gridStart.getMonth(),
                    gridStart.getDate() + i,
                )
                const iso = formatIsoDate(
                    cellDate.getFullYear(),
                    cellDate.getMonth(),
                    cellDate.getDate(),
                )
                cells.push({
                    iso,
                    day: cellDate.getDate(),
                    outside: cellDate.getMonth() !== this.viewMonth,
                    today: iso === today,
                    disabled: this.isDateDisabled(iso),
                })
            }
            return cells
        },

        isDateDisabled(iso) {
            if (this.min && iso < this.min.slice(0, 10)) return true
            if (this.max && iso > this.max.slice(0, 10)) return true
            return false
        },

        isSelected(iso) {
            if (this.mode === 'single') {
                return typeof this.value === 'string' && this.value.slice(0, 10) === iso
            }
            if (!Array.isArray(this.value)) return false
            return this.value.some((v) => typeof v === 'string' && v.slice(0, 10) === iso)
        },

        isInRange(iso) {
            if (this.mode !== 'range' || !Array.isArray(this.value) || this.value.length < 2) {
                return false
            }
            const a = typeof this.value[0] === 'string' ? this.value[0].slice(0, 10) : ''
            const b = typeof this.value[1] === 'string' ? this.value[1].slice(0, 10) : ''
            if (!a || !b) return false
            const [start, end] = a <= b ? [a, b] : [b, a]
            return iso > start && iso < end
        },

        prevMonth() {
            if (this._isDisabled()) return
            if (this.viewMonth === 0) {
                this.viewMonth = 11
                this.viewYear -= 1
            } else {
                this.viewMonth -= 1
            }
        },

        nextMonth() {
            if (this._isDisabled()) return
            if (this.viewMonth === 11) {
                this.viewMonth = 0
                this.viewYear += 1
            } else {
                this.viewMonth += 1
            }
        },

        selectToday() {
            if (this._isDisabled()) return
            const today = getTodayIso()
            if (this.isDateDisabled(today)) return
            const current = new Date()
            this.viewYear = current.getFullYear()
            this.viewMonth = current.getMonth()
            this.selectDate(today)
        },

        selectNow() {
            if (this._isDisabled()) return
            const today = getTodayIso()
            if (this.isDateDisabled(today)) return
            const current = new Date()
            this.viewYear = current.getFullYear()
            this.viewMonth = current.getMonth()
            if (this.withTime) {
                this.hour = pad(current.getHours())
                this.minute = pad(current.getMinutes())
                this.second = this.withSeconds ? pad(current.getSeconds()) : '00'
            }
            this.selectDate(today)
            if (this.withTime) {
                this.$nextTick(() => {
                    if (!destroyed) this.scrollTimeColumns(false)
                })
            }
        },

        selectDate(iso) {
            if (this._isDisabled() || this.isDateDisabled(iso)) return

            if (this.mode === 'multiple') {
                const list = Array.isArray(this.value) ? [...this.value] : []
                const idx = list.indexOf(iso)
                if (idx >= 0) list.splice(idx, 1)
                else list.push(iso)
                this.value = list.sort()
            } else if (this.mode === 'range') {
                const list = Array.isArray(this.value) ? [...this.value] : []
                if (list.length === 1 && list[0]) {
                    this.value = [list[0], iso].sort()
                    if (overlay) this.hide(true)
                } else {
                    this.value = [iso]
                }
            } else {
                this.value = this.withTime ? this.composeDateTime(iso) : iso
                if (overlay && !this.withTime) this.hide(true)
            }

            this.$dispatch('change', { value: this.value })
        },

        composeDateTime(dateIso) {
            const time = this.withSeconds
                ? `${this.hour}:${this.minute}:${this.second}`
                : `${this.hour}:${this.minute}`
            return `${dateIso}T${time}`
        },

        setTime(part, val) {
            if (this._isDisabled() || !['hour', 'minute', 'second'].includes(part)) return
            const max = part === 'hour' ? 23 : 59
            const clamped = Math.min(max, Math.max(0, Number(val) || 0))
            this[part] = pad(clamped)
            if (this.withTime) {
                const datePart =
                    typeof this.value === 'string' && parseIsoDate(this.value)
                        ? this.value.slice(0, 10)
                        : getTodayIso()
                if (this.isDateDisabled(datePart)) return
                this.value = this.composeDateTime(datePart)
                this.$dispatch('change', { value: this.value })
            }
        },

        clear() {
            if (this._isDisabled()) return
            this.value = this.mode === 'single' ? '' : []
            this.$dispatch('change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (isPickerTriggerKey(event)) {
                event.preventDefault()
                if (!this._isDisabled()) this.toggle()
            }
        },

        onPanelKeydown(event) {
            if (overlay && event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.hide(true)
                return
            }
            if (this.withTime) {
                handleTimeColumnKeydown(this, event, this.timeUnits)
            }
        },

        selectedList() {
            if (Array.isArray(this.value)) return this.value.filter(Boolean)
            return this.value ? [this.value] : []
        },

        displayText(placeholder = '') {
            if (this.mode === 'range' && Array.isArray(this.value)) {
                if (this.value.length === 2) return `${this.value[0]} ~ ${this.value[1]}`
                if (this.value.length === 1) return this.value[0]
                return placeholder
            }
            if (this.mode === 'multiple' && Array.isArray(this.value)) {
                return this.value.length ? this.value.join(', ') : placeholder
            }
            if (typeof this.value === 'string' && this.value) {
                return this.withTime ? this.value.replace('T', ' ') : this.value
            }
            return placeholder
        },

        destroy() {
            destroyed = true
            validator?.destroy()
            overlay?.destroy.call(this)
        },
    }
}
