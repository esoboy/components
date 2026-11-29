import { bindStepValidation } from '../core/form.js'
import { uiPopover } from '../core/overlay.js'

function pad(n) {
    return String(n).padStart(2, '0')
}

function formatIsoDate(year, month, day) {
    return `${year}-${pad(month + 1)}-${pad(day)}`
}

function parseIsoDate(str) {
    if (typeof str !== 'string') return null
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str.trim())
    if (!match) return null
    const y = Number(match[1])
    const m = Number(match[2]) - 1
    const d = Number(match[3])
    const date = new Date(y, m, d)
    if (date.getFullYear() !== y || date.getMonth() !== m || date.getDate() !== d) return null
    return { year: y, month: m, day: d }
}

function parseTimePart(str, withSeconds) {
    if (typeof str !== 'string') return { hour: '00', minute: '00', second: '00' }
    const match = /(?:T|\s|^)(\d{2}):(\d{2})(?::(\d{2}))?/.exec(str.trim())
    if (!match) return { hour: '00', minute: '00', second: '00' }
    return {
        hour: match[1],
        minute: match[2],
        second: withSeconds ? (match[3] ?? '00') : '00',
    }
}

export function uiCalendar({
    value = null,
    mode = 'single',
    min = null,
    max = null,
    weekStartsOn = 0,
    withTime = false,
    withSeconds = false,
    popover = false,
    required = false,
} = {}) {
    const todayDate = new Date()
    const todayIso = formatIsoDate(
        todayDate.getFullYear(),
        todayDate.getMonth(),
        todayDate.getDate(),
    )

    const cloneInitial = (val) => {
        if (mode === 'multiple' || mode === 'range') {
            return Array.isArray(val) ? [...val] : []
        }
        return val ?? ''
    }

    const seedStr = Array.isArray(value) ? value[0] : value
    const seed = parseIsoDate(seedStr)
    const timeSeed = parseTimePart(seedStr, withSeconds)
    const overlay = popover ? uiPopover() : null
    let validator = null

    return {
        ...(overlay ?? {}),
        value: cloneInitial(value),
        mode,
        min: min || null,
        max: max || null,
        weekStartsOn: Number(weekStartsOn) === 1 ? 1 : 0,
        withTime: Boolean(withTime),
        withSeconds: Boolean(withSeconds),
        required: Boolean(required),
        viewYear: seed ? seed.year : todayDate.getFullYear(),
        viewMonth: seed ? seed.month : todayDate.getMonth(),
        hour: timeSeed.hour,
        minute: timeSeed.minute,
        second: timeSeed.second,
        todayIso,

        init() {
            overlay?.init.call(this)
            validator = bindStepValidation(this.$root, {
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
                if (this.withTime && typeof next === 'string') {
                    const t = parseTimePart(next, this.withSeconds)
                    this.hour = t.hour
                    this.minute = t.minute
                    this.second = t.second
                }
            }
            this.$nextTick(() => syncFromValue(this.value))
            this.$watch('value', (next) => {
                syncFromValue(next)
                if (
                    this.mode === 'range'
                        ? this.selectedList().length >= 2
                        : this.selectedList().length > 0
                ) {
                    validator?.clear()
                }
            })
            if (overlay && this.withTime) {
                this.$watch('open', (isOpen) => {
                    if (isOpen) {
                        syncFromValue(this.value)
                        this.$nextTick(() => this.scrollTimeColumns(true))
                    }
                })
            }
        },

        scrollTimeColumns(instant = true) {
            const units = this.withSeconds ? ['hour', 'minute', 'second'] : ['hour', 'minute']
            for (const unit of units) {
                const list = this.$refs[`${unit}List`]
                if (!list) continue
                const opt = list.querySelector(
                    `[data-slot="time-option"][data-value="${this[unit]}"]`,
                )
                if (!opt) continue
                const top = Math.max(0, opt.offsetTop - (list.clientHeight - opt.offsetHeight) / 2)
                if (typeof list.scrollTo === 'function') {
                    list.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' })
                } else {
                    list.scrollTop = top
                }
            }
        },

        get days() {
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
                    today: iso === this.todayIso,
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
            const [start, end] = this.value
            return Boolean(start && end && iso > start && iso < end)
        },

        prevMonth() {
            if (this.viewMonth === 0) {
                this.viewMonth = 11
                this.viewYear -= 1
            } else {
                this.viewMonth -= 1
            }
        },

        nextMonth() {
            if (this.viewMonth === 11) {
                this.viewMonth = 0
                this.viewYear += 1
            } else {
                this.viewMonth += 1
            }
        },

        selectToday() {
            if (this.isDateDisabled(this.todayIso)) return
            const now = new Date()
            this.viewYear = now.getFullYear()
            this.viewMonth = now.getMonth()
            this.selectDate(this.todayIso)
        },

        selectNow() {
            if (this.isDateDisabled(this.todayIso)) return
            const now = new Date()
            this.viewYear = now.getFullYear()
            this.viewMonth = now.getMonth()
            if (this.withTime) {
                this.hour = pad(now.getHours())
                this.minute = pad(now.getMinutes())
                this.second = this.withSeconds ? pad(now.getSeconds()) : '00'
            }
            this.selectDate(this.todayIso)
            if (this.withTime) {
                this.$nextTick(() => this.scrollTimeColumns(false))
            }
        },

        selectDate(iso) {
            if (this.isDateDisabled(iso)) return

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

            this.$dispatch('ui-change', { value: this.value })
        },

        composeDateTime(dateIso) {
            const time = this.withSeconds
                ? `${this.hour}:${this.minute}:${this.second}`
                : `${this.hour}:${this.minute}`
            return `${dateIso}T${time}`
        },

        setTime(part, val) {
            this[part] = pad(Number(val))
            if (this.withTime) {
                const datePart =
                    typeof this.value === 'string' && parseIsoDate(this.value)
                        ? this.value.slice(0, 10)
                        : this.todayIso
                this.value = this.composeDateTime(datePart)
                this.$dispatch('ui-change', { value: this.value })
            }
        },

        clear() {
            this.value = this.mode === 'single' ? '' : []
            this.$dispatch('ui-change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (event.target !== event.currentTarget) return
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
                event.preventDefault()
                if (!isDisabled(this.$root)) this.toggle()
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
            validator?.destroy()
            overlay?.destroy.call(this)
        },
    }
}
