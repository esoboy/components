import { focusElement } from './dom.js'

export function pad(n) {
    return String(n).padStart(2, '0')
}

export function formatIsoDate(year, month, day) {
    return `${year}-${pad(month + 1)}-${pad(day)}`
}

export function getTodayIso() {
    const now = new Date()
    return formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate())
}

export function parseIsoDate(str) {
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

export function parseTimePart(str, withSeconds = true) {
    if (typeof str !== 'string') return null
    const match =
        /(?:T|\s|^)(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/i.exec(
            str.trim(),
        )
    if (!match) return null
    const h = Number(match[1])
    const m = Number(match[2])
    const s = match[3] !== undefined ? Number(match[3]) : 0
    if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) return null
    return { hour: pad(h), minute: pad(m), second: pad(withSeconds ? s : 0) }
}

export function resolveTimeColumnList(ctx, unit) {
    return (
        ctx.$refs?.[`${unit}List`] ??
        ctx.$refs?.panel?.querySelector(
            `[data-slot="time-column"][data-unit="${unit}"] [data-slot="time-column-list"]`,
        ) ??
        null
    )
}

export function scrollTimeColumn(list, option, instant = true) {
    if (!list || !option) return
    const top = Math.max(0, option.offsetTop - (list.clientHeight - option.offsetHeight) / 2)
    if (typeof list.scrollTo === 'function') {
        list.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' })
    } else {
        list.scrollTop = top
    }
}

export function scrollTimeColumns(ctx, units, instant = true) {
    for (const unit of units) {
        const list = resolveTimeColumnList(ctx, unit)
        if (!list) continue
        const selected = list.querySelector(`[data-slot="time-option"][data-value="${ctx[unit]}"]`)
        scrollTimeColumn(list, selected ?? list.querySelector('[data-slot="time-option"]'), instant)
    }
}

export function focusTimeUnit(ctx, unit) {
    const list = resolveTimeColumnList(ctx, unit)
    if (!list) return
    const target =
        list.querySelector(`[data-slot="time-option"][data-value="${ctx[unit]}"]`) ??
        list.querySelector('[data-slot="time-option"]')
    if (!target) return
    scrollTimeColumn(list, target, false)
    focusElement(target)
}

export function handleTimeColumnKeydown(ctx, event, units) {
    const option = event.target?.closest?.('[data-slot="time-option"]')
    const col = option?.closest?.('[data-slot="time-column"]')
    const unit = col?.dataset?.unit
    if (!option || !col || !unit) return false

    const options = Array.from(col.querySelectorAll('[data-slot="time-option"]:not(:disabled)'))
    const idx = options.indexOf(option)
    if (idx === -1) return false

    if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Home' ||
        event.key === 'End'
    ) {
        event.preventDefault()
        let nextIdx = idx
        if (event.key === 'ArrowDown') nextIdx = (idx + 1) % options.length
        else if (event.key === 'ArrowUp') nextIdx = (idx - 1 + options.length) % options.length
        else if (event.key === 'Home') nextIdx = 0
        else if (event.key === 'End') nextIdx = options.length - 1

        const nextOpt = options[nextIdx]
        if (nextOpt) {
            focusElement(nextOpt)
            scrollTimeColumn(resolveTimeColumnList(ctx, unit), nextOpt, false)
        }
        return true
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const unitIdx = units.indexOf(unit)
        if (unitIdx === -1) return false
        event.preventDefault()
        const nextUnit =
            event.key === 'ArrowRight'
                ? units[(unitIdx + 1) % units.length]
                : units[(unitIdx - 1 + units.length) % units.length]
        focusTimeUnit(ctx, nextUnit)
        return true
    }

    return false
}
