/**
 * Shared lazy component registration bus between core `dist/ui.js` and on-demand `@assets` chunks
 * (`dist/chunks/cropper.js`, `dist/chunks/signature.js`, `dist/chunks/tour.js`, `dist/editor.js`).
 *
 * Handles every load order safely:
 * - Chunk executes before `ui(Alpine)` -> queued in `bus.pending`, flushed when `ui(Alpine)` runs.
 * - Chunk executes after `ui(Alpine)` (e.g. Livewire conditional `@assets` mount or `wire:navigate`)
 *   -> registers immediately on `bus.alpine` (or `window.Alpine`).
 */

function getBus() {
    if (typeof window === 'undefined') return null
    return (window.__esoboyUi ??= {
        pending: new Map(),
        alpine: null,
    })
}

/**
 * @param {string} name
 * @param {(...args: any[]) => Record<string, any>} factory
 */
export function registerLazyComponent(name, factory) {
    const bus = getBus()
    if (!bus) return
    bus.pending.set(name, factory)
    const target = bus.alpine ?? window.Alpine
    if (target && typeof target.data === 'function') {
        target.data(name, factory)
    }
}

/**
 * Flush all queued lazy components onto an Alpine instance and remember it for future chunks.
 *
 * @param {any} Alpine
 */
export function flushLazyComponents(Alpine) {
    const bus = getBus()
    if (!bus) return
    bus.alpine = Alpine
    for (const [name, factory] of bus.pending) {
        Alpine.data(name, factory)
    }
}
