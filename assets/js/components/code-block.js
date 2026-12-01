function fallbackCopy(text) {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    try {
        ta.select()
        return Boolean(document.execCommand('copy'))
    } catch {
        return false
    } finally {
        ta.remove()
    }
}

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
            if (!text) return
            let ok = false
            if (navigator.clipboard?.writeText) {
                try {
                    await navigator.clipboard.writeText(text)
                    ok = true
                } catch {
                    ok = fallbackCopy(text)
                }
            } else {
                ok = fallbackCopy(text)
            }
            if (!ok || destroyed) return
            this.copied = true
            this.$dispatch('copied', { text })
            clearTimeout(this._timer)
            this._timer = setTimeout(() => {
                if (!destroyed) this.copied = false
            }, this.timeout)
        },
    }
}
