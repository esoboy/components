export function normalizeList(value) {
    if (Array.isArray(value)) return value.map((item) => String(item))
    return []
}

// Keep the reactive Set stable so a binding on has(key) only runs when that key changes.
export function syncKeys(current, next) {
    for (const key of current) if (!next.has(key)) current.delete(key)
    for (const key of next) if (!current.has(key)) current.add(key)
}

export function hasScalarValue(value) {
    return value !== null && value !== undefined && value !== ''
}

export function hasValue(list, candidate) {
    if (!Array.isArray(list)) return false
    const key = String(candidate)
    return list.some((item) => String(item) === key)
}

export function toggleListValue(list, candidate, { stringify = false } = {}) {
    const next = Array.isArray(list) ? [...list] : []
    const key = String(candidate)
    const idx = next.findIndex((item) => String(item) === key)
    if (idx >= 0) {
        next.splice(idx, 1)
    } else {
        next.push(stringify ? key : candidate)
    }
    return next
}

export function stepPrecision(step) {
    const num = Number(step)
    if (!Number.isFinite(num) || num === 0) return 0
    const str = num.toString().toLowerCase()
    if (str.includes('e-')) {
        const [mantissa, exp] = str.split('e-')
        const frac = (mantissa.split('.')[1] ?? '').length
        return Number(exp) + frac
    }
    if (str.includes('e+')) return 0
    return (str.split('.')[1] ?? '').length
}

export function roundToPrecision(num, decimals) {
    const places = Math.max(0, Math.min(20, Math.floor(Number(decimals) || 0)))
    return Number(Number(num).toFixed(places))
}
