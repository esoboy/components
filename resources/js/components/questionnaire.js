export function uiQuestionnaire(config = {}) {
    return {
        index: Number(config.start ?? 0),
        total: Number(config.total ?? 0),
        errorMessage: '',
        requiredText: String(config.requiredText ?? ''),
        _root: null,

        init() {
            this._root = this.$el
            this.$nextTick(() => {
                const steps = this._steps()
                this.total = steps.length
                if (this.index >= this.total) this.index = 0
                this._syncSteps()
            })
        },

        _steps() {
            if (!this._root) return []
            return Array.from(this._root.querySelectorAll('[data-slot="questionnaire-question"]'))
        },

        _syncSteps() {
            this._steps().forEach((el, idx) => {
                if (idx === this.index) {
                    el.removeAttribute('data-hidden')
                } else {
                    el.setAttribute('data-hidden', '')
                }
            })
        },

        get progressPercent() {
            if (this.total <= 0) return 0
            return Math.round(((this.index + 1) / this.total) * 100)
        },

        get isFirst() {
            return this.index <= 0
        },

        get isLast() {
            return this.total <= 1 || this.index >= this.total - 1
        },

        _validateCurrent() {
            const step = this._steps()[this.index]
            if (!step) return true
            const composites = Array.from(step.querySelectorAll('[data-required]'))
            for (const control of composites) {
                if (typeof control.__uiValidate === 'function' && !control.__uiValidate()) {
                    this.errorMessage = this.requiredText || ''
                    return false
                }
            }
            const fields = Array.from(step.querySelectorAll('input, textarea, select'))
            for (const field of fields) {
                if (field.disabled || field.type === 'hidden') continue
                if (typeof field.checkValidity === 'function' && !field.checkValidity()) {
                    field.focus?.()
                    this.errorMessage = this.requiredText || field.validationMessage || ''
                    return false
                }
            }
            this.errorMessage = ''
            return true
        },

        next() {
            if (this.isLast) return
            if (!this._validateCurrent()) return
            this.index += 1
            this._syncSteps()
            this.$dispatch('step-change', { index: this.index, total: this.total })
        },

        prev() {
            if (this.isFirst) return
            this.errorMessage = ''
            this.index -= 1
            this._syncSteps()
            this.$dispatch('step-change', { index: this.index, total: this.total })
        },

        goTo(idx) {
            const target = Math.max(0, Math.min(this.total - 1, Number(idx)))
            if (target > this.index && !this._validateCurrent()) return
            this.errorMessage = ''
            this.index = target
            this._syncSteps()
        },
    }
}
