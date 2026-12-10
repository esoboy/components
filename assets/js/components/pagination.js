import { readDomNumber } from '../core/dom.js'

export function uiPaginationJump(config = {}) {
    const initialLast = Math.max(1, Number(config.last) || 1)

    return {
        pageName: String(config.pageName ?? 'page'),
        last: initialLast,
        page: '',

        submit() {
            const raw = String(this.page ?? '').trim()
            if (raw === '') return
            const n = Number(raw)
            const liveLast = Math.max(
                1,
                readDomNumber(this.$root ?? this.$el, 'data-last', this.last) ?? this.last,
            )
            this.last = liveLast
            if (!Number.isInteger(n) || n < 1 || n > liveLast) return

            if (typeof this.$wire?.$id === 'string' && typeof this.$wire?.gotoPage === 'function') {
                this.$wire.gotoPage(n, this.pageName)
            } else {
                this.$dispatch('ui-page-jump', { page: n, pageName: this.pageName })
            }
            this.page = ''
        },
    }
}
