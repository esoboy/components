export function uiQuestionnaire(config = {}) {
    let destroyed = false

    return {
        index: Number(config.start ?? 0),
        total: Number(config.total ?? 0),
        errorMessage: '',
        requiredText: String(config.requiredText ?? ''),

        init() {
            this.$nextTick(() => {
                if (destroyed) return
                const steps = this._steps()
                this.total = steps.length
                if (this.index < 0 || this.index >= this.total) this.index = 0
                this._syncSteps()
            })
        },

        destroy() {
            destroyed = true
        },

        _steps() {
            const root = this.$root ?? this.$el
            if (!root) return []
            return Array.from(root.querySelectorAll('[data-slot="questionnaire-question"]'))
        },

        isStepHidden(el) {
            const steps = this._steps()
            const idx = steps.indexOf(el)
            return idx >= 0 && idx !== this.index
        },

        _syncSteps() {
            const steps = this._steps()
            this.total = steps.length
            steps.forEach((el, idx) => {
                el.toggleAttribute('data-hidden', idx !== this.index)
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

        _validateStep(stepIndex) {
            const step = this._steps()[stepIndex]
            if (!step) return true
            const candidates = Array.from(
                step.querySelectorAll('[data-required], input, textarea, select'),
            )
            for (const el of candidates) {
                if (typeof el.__uiValidate === 'function') {
                    if (!el.__uiValidate({ focus: stepIndex === this.index })) {
                        this.errorMessage = this.requiredText
                        return false
                    }
                    continue
                }
                if (
                    el.matches('input, textarea, select') &&
                    !el.disabled &&
                    el.type !== 'hidden' &&
                    typeof el.checkValidity === 'function' &&
                    !el.checkValidity()
                ) {
                    if (stepIndex === this.index) el.focus?.()
                    const { valueMissing, badInput, customError } = el.validity
                    const missing = valueMissing && !badInput && !customError
                    this.errorMessage = (missing && this.requiredText) || el.validationMessage || ''
                    return false
                }
            }
            this.errorMessage = ''
            return true
        },

        _validateCurrent() {
            return this._validateStep(this.index)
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
            if (this.total <= 0) return
            const parsed = Number(idx)
            const target = Math.max(
                0,
                Math.min(this.total - 1, Number.isFinite(parsed) ? parsed : 0),
            )
            if (target === this.index) return
            if (target > this.index) {
                for (let stepIdx = this.index; stepIdx < target; stepIdx++) {
                    if (!this._validateStep(stepIdx)) {
                        if (stepIdx !== this.index) {
                            this.index = stepIdx
                            this._syncSteps()
                            this._validateStep(stepIdx)
                            this.$dispatch('step-change', { index: this.index, total: this.total })
                        }
                        return
                    }
                }
            }
            this.errorMessage = ''
            this.index = target
            this._syncSteps()
            this.$dispatch('step-change', { index: this.index, total: this.total })
        },
    }
}
