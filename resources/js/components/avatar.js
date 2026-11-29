export function uiAvatarImage() {
    let observer = null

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
            if ((!src || !src.trim()) && (!srcset || !srcset.trim())) {
                img.removeAttribute('data-loaded')
                img.setAttribute('data-failed', '')
                return
            }
            if (img.complete) {
                if (img.naturalWidth > 0) {
                    img.removeAttribute('data-failed')
                    img.setAttribute('data-loaded', '')
                } else {
                    img.removeAttribute('data-loaded')
                    img.setAttribute('data-failed', '')
                }
            }
        },

        onLoad() {
            this.$el.removeAttribute('data-failed')
            this.$el.setAttribute('data-loaded', '')
        },

        onError() {
            this.$el.removeAttribute('data-loaded')
            this.$el.setAttribute('data-failed', '')
        },

        destroy() {
            observer?.disconnect()
            observer = null
        },
    }
}
