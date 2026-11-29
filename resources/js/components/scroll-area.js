export function uiScrollArea() {
    return {
        fadeTop: false,
        fadeBottom: false,
        fadeLeft: false,
        fadeRight: false,

        init() {
            this.$nextTick(() => this.update())
        },

        update() {
            const el = this.$refs.viewport
            if (!el) return
            this.fadeTop = el.scrollTop > 1
            this.fadeBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1
            this.fadeLeft = el.scrollLeft > 1
            this.fadeRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
        },
    }
}
