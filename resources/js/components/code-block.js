export function uiCodeBlock(config = {}) {
    return {
        copied: false,
        timeout: Number(config.timeout ?? 1800),
        _timer: null,

        destroy() {
            clearTimeout(this._timer)
        },

        async copy() {
            const text = this.$refs.code?.textContent ?? ''
            if (!text) return
            try {
                if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(text)
                } else {
                    const ta = document.createElement('textarea')
                    ta.value = text
                    ta.setAttribute('readonly', '')
                    ta.style.position = 'fixed'
                    ta.style.opacity = '0'
                    document.body.appendChild(ta)
                    ta.select()
                    document.execCommand('copy')
                    ta.remove()
                }
                this.copied = true
                this.$dispatch('copied', { text })
                clearTimeout(this._timer)
                this._timer = setTimeout(() => {
                    this.copied = false
                }, this.timeout)
            } catch {
                // ignore clipboard permission errors
            }
        },
    }
}
