export function uiMentions(config = {}) {
    return {
        value: String(config.value ?? ''),
        trigger: String(config.trigger ?? '@'),
        remote: Boolean(config.remote),
        debounceMs: Number(config.debounce ?? 250),
        open: false,
        query: '',
        activeIndex: -1,
        visibleCount: 0,
        _mentionStart: -1,
        _debounceTimer: null,

        init() {
            this.$nextTick(() => this._filterItems())
        },

        destroy() {
            clearTimeout(this._debounceTimer)
        },

        _items() {
            const panel = this.$refs.panel
            if (!panel) return []
            return Array.from(panel.querySelectorAll('[data-slot="mentions-item"]'))
        },

        _visibleItems() {
            return this._items().filter(
                (el) => !el.hasAttribute('data-hidden') && !el.hasAttribute('data-disabled'),
            )
        },

        _filterItems() {
            const q = this.query.trim().toLowerCase()
            let count = 0
            for (const el of this._items()) {
                const label = (el.dataset.label || el.textContent || '').trim().toLowerCase()
                const value = (el.dataset.value || '').toLowerCase()
                const match = this.remote || !q || label.includes(q) || value.includes(q)
                if (match) {
                    el.removeAttribute('data-hidden')
                    count += 1
                } else {
                    el.setAttribute('data-hidden', '')
                }
            }
            this.visibleCount = count
            this.activeIndex = count > 0 ? 0 : -1
            this._syncActive()
        },

        _syncActive() {
            const visible = this._visibleItems()
            visible.forEach((el, index) => {
                if (index === this.activeIndex) {
                    el.setAttribute('data-active', '')
                    el.scrollIntoView?.({ block: 'nearest' })
                } else {
                    el.removeAttribute('data-active')
                }
            })
        },

        _openPanel() {
            this.open = true
            const panel = this.$refs.panel
            if (panel && !panel.matches(':popover-open')) {
                try {
                    panel.showPopover()
                } catch {
                    // ignore
                }
            }
        },

        close() {
            this.open = false
            this._mentionStart = -1
            this.query = ''
            const panel = this.$refs.panel
            if (panel && panel.matches(':popover-open')) {
                try {
                    panel.hidePopover()
                } catch {
                    // ignore
                }
            }
        },

        onInput(event) {
            const textarea = event.target
            this.value = textarea.value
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
                clearTimeout(this._debounceTimer)
                this._debounceTimer = setTimeout(() => {
                    this.$dispatch('search', { query: this.query, trigger: this.trigger })
                }, this.debounceMs)
            }
        },

        onKeydown(event) {
            if (!this.open) return
            const visible = this._visibleItems()
            if (event.key === 'Escape') {
                event.preventDefault()
                this.close()
                return
            }
            if (event.key === 'ArrowDown' && visible.length > 0) {
                event.preventDefault()
                this.activeIndex = (this.activeIndex + 1) % visible.length
                this._syncActive()
            } else if (event.key === 'ArrowUp' && visible.length > 0) {
                event.preventDefault()
                this.activeIndex = (this.activeIndex - 1 + visible.length) % visible.length
                this._syncActive()
            } else if ((event.key === 'Enter' || event.key === 'Tab') && visible.length > 0) {
                const active = visible[this.activeIndex] ?? visible[0]
                if (active) {
                    event.preventDefault()
                    this.pick(active.dataset.value ?? '', active.dataset.label ?? '')
                }
            }
        },

        pick(val) {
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
                textarea.value = nextText
                textarea.focus()
                textarea.setSelectionRange(nextCaret, nextCaret)
                textarea.dispatchEvent(new Event('input', { bubbles: true }))
            })
            this.$dispatch('mention', { value: val, trigger: this.trigger })
        },
    }
}
