export function uiPaginationJump(config = {}) {
    return {
        pageName: String(config.pageName ?? 'page'),
        last: Math.max(1, Number(config.last) || 1),
        page: '',

        submit() {
            const raw = String(this.page ?? '').trim()
            if (raw === '') return
            const n = Number(raw)
            if (!Number.isInteger(n) || n < 1 || n > this.last) return

            if (typeof this.$wire?.$id === 'string' && typeof this.$wire?.gotoPage === 'function') {
                this.$wire.gotoPage(n, this.pageName)
            } else {
                this.$dispatch('ui-page-jump', { page: n, pageName: this.pageName })
            }
            this.page = ''
        },
    }
}
