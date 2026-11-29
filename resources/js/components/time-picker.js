import { focusElement, isDisabled } from '../core/dom.js'
import { bindStepValidation } from '../core/form.js'
import { uiPopover } from '../core/overlay.js'

function pad(n) {
    return String(n).padStart(2, '0')
}

function parseTime(str) {
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(str ?? '').trim())
    if (!match) return null
    const h = Math.min(23, Math.max(0, Number(match[1])))
    const m = Math.min(59, Math.max(0, Number(match[2])))
    const s = Math.min(59, Math.max(0, Number(match[3] ?? 0)))
    return { hour: pad(h), minute: pad(m), second: pad(s) }
}

function scrollColumnToOption(list, option, instant = true) {
    if (!list || !option) return
    const targetTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2
    const top = Math.max(0, targetTop)
    if (typeof list.scrollTo === 'function') {
        list.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' })
    } else {
        list.scrollTop = top
    }
}

export function uiTimePicker({ value = '', withSeconds = false, required = false } = {}) {
    const initial = typeof value === 'string' ? value : ''
    const popover = uiPopover()
    let validator = null

    const initialParts = parseTime(initial) ?? { hour: '00', minute: '00', second: '00' }

    return {
        ...popover,
        value: initial,
        withSeconds: Boolean(withSeconds),
        required: Boolean(required),
        hour: initialParts.hour,
        minute: initialParts.minute,
        second: initialParts.second,

        init() {
            popover.init.call(this)
            validator = bindStepValidation(this.$root, {
                required: this.required,
                isEmpty: () => !this.hasValue,
                focusTarget: () => this.$refs.trigger,
            })
            this.$nextTick(() => {
                this.syncParts(this.value)
            })
            this.$watch('value', (next) => {
                this.syncParts(next)
                if (this.hasValue) validator?.clear()
            })
            this.$watch('open', (isOpen) => {
                if (isOpen) {
                    this.syncParts(this.value)
                    this.$nextTick(() => this.scrollToSelected(true))
                }
            })
        },

        get hasValue() {
            return parseTime(this.value) !== null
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
            const parsed = parseTime(str)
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

        _columnList(unit) {
            return (
                this.$refs[`${unit}List`] ??
                this.$refs.panel?.querySelector(
                    `[data-slot="time-column"][data-unit="${unit}"] [data-slot="time-column-list"]`,
                )
            )
        },

        scrollToSelected(instant = true) {
            for (const unit of this.units) {
                const list = this._columnList(unit)
                if (!list) continue
                const selected = list.querySelector(
                    `[data-slot="time-option"][data-value="${this[unit]}"]`,
                )
                scrollColumnToOption(
                    list,
                    selected ?? list.querySelector('[data-slot="time-option"]'),
                    instant,
                )
            }
        },

        focusUnit(unit) {
            const list = this._columnList(unit)
            if (!list) return
            const target =
                list.querySelector(`[data-slot="time-option"][data-value="${this[unit]}"]`) ??
                list.querySelector('[data-slot="time-option"]')
            if (!target) return
            scrollColumnToOption(list, target, false)
            focusElement(target)
        },

        openPanel() {
            if (isDisabled(this.$root)) return
            this.syncParts(this.value)
            this.show()
            this._sync(true)
            this.$nextTick(() => {
                this.scrollToSelected(true)
                const list = this._columnList('hour')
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
            if (!['hour', 'minute', 'second'].includes(unit)) return
            this[unit] = pad(Number(num))
            this.value = this.formatValue()
            this.$dispatch('ui-change', { value: this.value })
            this.$nextTick(() => {
                const list = this._columnList(unit)
                const opt = list?.querySelector(
                    `[data-slot="time-option"][data-value="${this[unit]}"]`,
                )
                scrollColumnToOption(list, opt, false)
            })
        },

        selectNow() {
            const now = new Date()
            this.hour = pad(now.getHours())
            this.minute = pad(now.getMinutes())
            this.second = this.withSeconds ? pad(now.getSeconds()) : '00'
            this.value = this.formatValue()
            this.$dispatch('ui-change', { value: this.value })
            this.$nextTick(() => this.scrollToSelected(false))
        },

        clear() {
            this.value = ''
            this.syncParts('')
            this.$dispatch('ui-change', { value: this.value })
        },

        onTriggerKeydown(event) {
            if (event.target !== event.currentTarget) return
            if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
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

            const option = event.target?.closest?.('[data-slot="time-option"]')
            const col = option?.closest?.('[data-slot="time-column"]')
            const unit = col?.dataset?.unit
            if (!option || !col || !unit) return

            const options = Array.from(
                col.querySelectorAll('[data-slot="time-option"]:not(:disabled)'),
            )
            const idx = options.indexOf(option)
            if (idx === -1) return

            if (
                event.key === 'ArrowDown' ||
                event.key === 'ArrowUp' ||
                event.key === 'Home' ||
                event.key === 'End'
            ) {
                event.preventDefault()
                let nextIdx = idx
                if (event.key === 'ArrowDown') nextIdx = (idx + 1) % options.length
                else if (event.key === 'ArrowUp')
                    nextIdx = (idx - 1 + options.length) % options.length
                else if (event.key === 'Home') nextIdx = 0
                else if (event.key === 'End') nextIdx = options.length - 1

                const nextOpt = options[nextIdx]
                if (nextOpt) {
                    focusElement(nextOpt)
                    scrollColumnToOption(this._columnList(unit), nextOpt, false)
                }
                return
            }

            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                const units = this.units
                const unitIdx = units.indexOf(unit)
                if (unitIdx === -1) return
                event.preventDefault()
                const nextUnit =
                    event.key === 'ArrowRight'
                        ? units[(unitIdx + 1) % units.length]
                        : units[(unitIdx - 1 + units.length) % units.length]
                this.focusUnit(nextUnit)
            }
        },

        destroy() {
            validator?.destroy()
            popover.destroy.call(this)
        },
    }
}
