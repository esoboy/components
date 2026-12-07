export function uiCodeBlock(config = {}) {
    let destroyed = false

    return {
        copied: false,
        timeout: Number(config.timeout ?? 1800),
        _timer: null,

        destroy() {
            destroyed = true
            clearTimeout(this._timer)
            this._timer = null
        },

        async copy() {
            const text = this.$refs.code?.textContent ?? ''
            if (!text || !navigator.clipboard?.writeText) return
            try {
                await navigator.clipboard.writeText(text)
            } catch {
                return
            }
            if (destroyed) return
            this.copied = true
            this.$dispatch('copied', { text })
            clearTimeout(this._timer)
            this._timer = setTimeout(() => {
                if (!destroyed) this.copied = false
            }, this.timeout)
        },
    }
}
