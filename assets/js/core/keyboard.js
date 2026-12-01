import { focusElement, isRtl } from './dom.js'

export function navigateItems(
    event,
    items,
    { orientation = 'vertical', loop = true, current = document.activeElement } = {},
) {
    if (!items.length) return null

    const rtl = orientation === 'horizontal' && isRtl(current ?? items[0])
    const nextKey = orientation === 'horizontal' ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    const prevKey = orientation === 'horizontal' ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const index = items.indexOf(current)

    let targetIndex = -1
    if (event.key === nextKey) {
        targetIndex =
            index === -1 ? 0 : index + 1 >= items.length ? (loop ? 0 : items.length - 1) : index + 1
    } else if (event.key === prevKey) {
        targetIndex =
            index === -1
                ? items.length - 1
                : index - 1 < 0
                  ? loop
                      ? items.length - 1
                      : 0
                  : index - 1
    } else if (event.key === 'Home') {
        targetIndex = 0
    } else if (event.key === 'End') {
        targetIndex = items.length - 1
    } else {
        return null
    }

    event.preventDefault()
    event.stopPropagation()
    const target = items[targetIndex]
    focusElement(target)
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return target
}

export function createTypeahead(timeout = 500) {
    let buffer = ''
    let timer = null

    return {
        match(event, items) {
            if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) {
                return null
            }
            if (event.key === ' ' && !buffer) return null

            const char = event.key.toLowerCase()
            clearTimeout(timer)
            const repeated = buffer.length > 0 && [...buffer].every((c) => c === char)
            buffer = repeated ? char : buffer + char
            timer = setTimeout(() => {
                buffer = ''
            }, timeout)

            const currentIndex = items.indexOf(document.activeElement)
            const start =
                currentIndex >= 0 && (repeated || buffer.length === 1)
                    ? currentIndex + 1
                    : Math.max(0, currentIndex)
            const ordered = [...items.slice(start), ...items.slice(0, start)]

            const hit = ordered.find((item) => {
                const text = (item.dataset.label || item.textContent || '').trim().toLowerCase()
                return text.startsWith(buffer)
            })

            if (hit) {
                event.preventDefault()
                focusElement(hit)
                hit.scrollIntoView({ block: 'nearest' })
            }
            return hit ?? null
        },
        reset() {
            clearTimeout(timer)
            buffer = ''
        },
    }
}
