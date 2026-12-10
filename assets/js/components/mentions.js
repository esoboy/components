import { createDisabledResolver, visibleItems } from '../core/dom.js'
import { attachStepValidation } from '../core/form.js'
import { uiPopover } from '../core/overlay.js'
import {
    createDebouncedEmitter,
    createHighlightMethods,
    isComposingEvent,
    matchesSearch,
    normalizeQuery,
    observeListMutations,
} from '../core/search.js'

const ITEM_SELECTOR = '[data-slot="mentions-item"]'

export function uiMentions(config = {}) {
    const overlay = uiPopover()
    const disabledState = createDisabledResolver(config.disabled)
    let emitter = null
    let cleanupObserver = () => {}
    let validator = null
    let destroyed = false

    const highlight = createHighlightMethods({
        getContainer: (ctx) => ctx.$refs.panel,
        getItems: (_ctx, container) => visibleItems(container, ITEM_SELECTOR),
        getInput: (ctx) => ctx.$refs.textarea,
        itemSelector: ITEM_SELECTOR,
        extraAttr: 'data-active',
    })

    return {
        ...overlay,
        ...highlight,
        value: String(config.value ?? ''),
        trigger: String(config.trigger ?? '@'),
        remote: Boolean(config.remote),
        disabled: Boolean(config.disabled),
        required: Boolean(config.required),
        query: '',
        activeIndex: -1,
        visibleCount: 0,
        _mentionStart: -1,

        init() {
            disabledState.init(this.$root)
            overlay.init.call(this)
            emitter = createDebouncedEmitter(
                (term) => this.$dispatch('search', { query: term, trigger: this.trigger }),
                config.debounce ?? 250,
            )
            validator = attachStepValidation(this, {
                required: this.required,
                isEmpty: () => String(this.value ?? '').trim() === '',
                focusTarget: () => this.$refs.textarea,
            })

            this.$nextTick(() => {
                if (destroyed) return
                this.$watch('open', (isOpen) => {
                    if (destroyed) return
                    if (isOpen) {
                        this._startListObserver()
                    } else {
                        this._stopListObserver()
                    }
                })
                if (this.open) {
                    this._filterItems()
                    this._startListObserver()
                }
            })
        },

        _startListObserver() {
            this._stopListObserver()
            if (this.$refs.panel) {
                cleanupObserver = observeListMutations(this.$refs.panel, () => {
                    if (!destroyed && this.open) this._filterItems()
                })
            }
        },

        _stopListObserver() {
            cleanupObserver()
            cleanupObserver = () => {}
        },

        destroy() {
            destroyed = true
            emitter?.cancel()
            this._stopListObserver()
            validator?.destroy()
            overlay.destroy.call(this)
        },

        _isDisabled() {
            return disabledState.check(this.$root)
        },

        _items() {
            const panel = this.$refs.panel
            if (!panel) return []
            return Array.from(panel.querySelectorAll(ITEM_SELECTOR))
        },

        _visibleItems() {
            return visibleItems(this.$refs.panel, ITEM_SELECTOR)
        },

        _filterItems() {
            const needle = normalizeQuery(this.query)
            let count = 0
            for (const el of this._items()) {
                const hay = [
                    el.dataset.label ?? '',
                    el.dataset.value ?? '',
                    el.textContent ?? '',
                ].join(' ')
                const match = this.remote || !needle || matchesSearch(hay, this.query)
                el.toggleAttribute('data-hidden', !match)
                if (match) count += 1
            }
            this.visibleCount = count
            this.syncHighlight()
        },

        _openPanel() {
            if (this._isDisabled()) return
            this.show()
        },

        close() {
            this._mentionStart = -1
            this.query = ''
            overlay.hide.call(this, false)
        },

        onInput(event) {
            if (this._isDisabled()) return
            const textarea = event.target
            this.value = textarea.value
            if (isComposingEvent(event)) return

            const caret = textarea.selectionStart ?? this.value.length
            const before = this.value.slice(0, caret)
            const triggerIdx = before.lastIndexOf(this.trigger)

            if (triggerIdx === -1) {
                this.close()
                return
            }

            const prevChar = triggerIdx > 0 ? before[triggerIdx - 1] : ''
            if (prevChar && !/\s/.test(prevChar)) {
                this.close()
                return
            }

            const afterTrigger = before.slice(triggerIdx + this.trigger.length)
            if (/\s/.test(afterTrigger)) {
                this.close()
                return
            }

            this._mentionStart = triggerIdx
            this.query = afterTrigger
            this._filterItems()
            this._openPanel()

            if (this.remote) {
                emitter?.schedule(this.query)
            }
        },

        onKeydown(event) {
            if (!this.open || isComposingEvent(event)) return
            const visible = this._visibleItems()
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.close()
                return
            }
            if (event.key === 'ArrowDown' && visible.length > 0) {
                event.preventDefault()
                this.moveHighlight(1)
            } else if (event.key === 'ArrowUp' && visible.length > 0) {
                event.preventDefault()
                this.moveHighlight(-1)
            } else if ((event.key === 'Enter' || event.key === 'Tab') && visible.length > 0) {
                const active = visible[this.activeIndex] ?? visible[0]
                if (active) {
                    event.preventDefault()
                    this.pick(active.dataset.value ?? '', active.dataset.label ?? '')
                }
            }
        },

        onNativeChange() {
            if (this._isDisabled()) return
            this.$dispatch('change', { value: this.value })
        },

        pick(val) {
            if (this._isDisabled()) return
            const textarea = this.$refs.textarea
            if (!textarea || this._mentionStart < 0) return
            const caret = textarea.selectionStart ?? this.value.length
            const insertion = `${this.trigger}${val} `
            const nextText =
                this.value.slice(0, this._mentionStart) + insertion + this.value.slice(caret)
            const nextCaret = this._mentionStart + insertion.length
            this.value = nextText
            this.close()
            this.$nextTick(() => {
                if (destroyed) return
                textarea.value = nextText
                textarea.focus()
                textarea.setSelectionRange(nextCaret, nextCaret)
                textarea.dispatchEvent(new Event('input', { bubbles: true }))
            })
            this.$dispatch('mention', { value: val, trigger: this.trigger })
            this.$dispatch('change', { value: this.value })
        },
    }
}
