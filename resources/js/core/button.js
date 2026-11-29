import { resolveForm } from './form.js'

function isLivewireSubmitForm(form) {
    if (!form?.attributes) return false
    return Array.from(form.attributes).some((attr) => attr.name.startsWith('wire:submit'))
}

export function uiButtonLoading() {
    let cleanup = () => {}
    let timer = null

    return {
        loading: false,

        init() {
            const button = this.$el
            const form = resolveForm(button)
            if (!form) return

            let submittedBySelf = false
            let observer = null

            const onSubmit = (event) => {
                if (event.submitter && event.submitter !== button) return

                if (isLivewireSubmitForm(form)) {
                    submittedBySelf = true
                    return
                }

                clearTimeout(timer)
                // Defer to a macrotask so all synchronous submit listeners finish
                // setting event.defaultPrevented before we lock the button.
                timer = setTimeout(() => {
                    if (!event.defaultPrevented && button.isConnected) {
                        this.loading = true
                    }
                }, 0)
            }

            const onPageShow = () => {
                clearTimeout(timer)
                submittedBySelf = false
                this.loading = false
            }

            if (isLivewireSubmitForm(form) && typeof MutationObserver !== 'undefined') {
                const isSingleSubmitter = () =>
                    form.querySelectorAll(
                        'button[type="submit"], input[type="submit"], button:not([type])',
                    ).length <= 1

                observer = new MutationObserver(() => {
                    const formLoading = form.hasAttribute('data-loading')
                    if (formLoading && (submittedBySelf || isSingleSubmitter())) {
                        this.loading = true
                    } else if (!formLoading && this.loading) {
                        submittedBySelf = false
                        this.loading = false
                    }
                })
                observer.observe(form, {
                    attributes: true,
                    attributeFilter: ['data-loading'],
                })
            }

            form.addEventListener('submit', onSubmit)
            window.addEventListener('pageshow', onPageShow)

            cleanup = () => {
                clearTimeout(timer)
                observer?.disconnect()
                form.removeEventListener('submit', onSubmit)
                window.removeEventListener('pageshow', onPageShow)
            }
        },

        destroy() {
            cleanup()
        },
    }
}
