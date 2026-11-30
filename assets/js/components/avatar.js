export function uiAvatarImage() {
    let observer = null
    let destroyed = false
    let token = 0

    return {
        init() {
            const img = this.$el
            this.sync()
            if (typeof MutationObserver !== 'undefined') {
                observer = new MutationObserver(() => {
                    img.removeAttribute('data-loaded')
                    img.removeAttribute('data-failed')
                    this.sync()
                })
                observer.observe(img, {
                    attributes: true,
                    attributeFilter: ['src', 'srcset'],
                })
            }
        },

        sync() {
            const img = this.$el
            const src = img.getAttribute('src')
            const srcset = img.getAttribute('srcset')
            const currentToken = ++token
            if ((!src || !src.trim()) && (!srcset || !srcset.trim())) {
                img.removeAttribute('data-loaded')
                img.setAttribute('data-failed', '')
                return
            }
            if (img.complete) {
                if (img.naturalWidth > 0 || img.naturalHeight > 0) {
                    img.removeAttribute('data-failed')
                    img.setAttribute('data-loaded', '')
                } else if (typeof img.decode === 'function') {
                    img.decode().then(
                        () => {
                            if (destroyed || currentToken !== token) return
                            img.removeAttribute('data-failed')
                            img.setAttribute('data-loaded', '')
                        },
                        () => {
                            if (destroyed || currentToken !== token) return
                            img.removeAttribute('data-loaded')
                            img.setAttribute('data-failed', '')
                        },
                    )
                } else {
                    img.removeAttribute('data-loaded')
                    img.setAttribute('data-failed', '')
                }
            }
        },

        onLoad() {
            token += 1
            this.$el.removeAttribute('data-failed')
            this.$el.setAttribute('data-loaded', '')
        },

        onError() {
            token += 1
            this.$el.removeAttribute('data-loaded')
            this.$el.setAttribute('data-failed', '')
        },

        destroy() {
            destroyed = true
            token += 1
            observer?.disconnect()
            observer = null
        },
    }
}
