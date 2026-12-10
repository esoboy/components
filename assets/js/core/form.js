import { focusElement, isDisabled } from './dom.js'

/**
 * Bridge internal `focusout` on composite `x-modelable` controls into a non-bubbling
 * `blur` event on the root container when focus truly leaves the widget, enabling
 * Livewire 4 `wire:model.live.blur` on every composite form control.
 *
 * @param {Element|null|undefined} element
 * @returns {() => void}
 */
export function bindCompositeBlur(element) {
    if (!element || typeof element.addEventListener !== 'function') return () => {}

    const onFocusOut = (event) => {
        if (event.target === element) return
        const next = event.relatedTarget
        if (next && element.contains(next)) return
        if (typeof FocusEvent !== 'undefined') {
            element.dispatchEvent(new FocusEvent('blur', { bubbles: false, relatedTarget: next }))
        } else {
            element.dispatchEvent(new Event('blur', { bubbles: false }))
        }
    }

    element.addEventListener('focusout', onFocusOut)
    return () => {
        element.removeEventListener('focusout', onFocusOut)
    }
}

/**
 * Register a lightweight required check on composite controls for multi-step
 * `<x-ui::questionnaire>` progression without intercepting Livewire `<form wire:submit>`,
 * and automatically bridge composite `blur` for Livewire 4 `wire:model.live.blur`.
 */
export function bindStepValidation(
    element,
    { required = false, isEmpty = () => false, focusTarget = null, message = '' } = {},
) {
    if (!element) {
        return {
            validate: () => true,
            clear: () => {},
            destroy: () => {},
        }
    }

    const hadInitialAttr = element.hasAttribute('data-required')
    const isRequired = () =>
        element.hasAttribute('data-required') || (Boolean(required) && !hadInitialAttr)
    const cleanupBlur = bindCompositeBlur(element)

    const clear = () => {
        if (!element.hasAttribute('data-client-invalid')) return
        element.removeAttribute('data-client-invalid')
        element.removeAttribute('data-invalid')
        element.removeAttribute('aria-invalid')
    }

    const validate = ({ focus = true } = {}) => {
        if (!isRequired() || isDisabled(element)) {
            clear()
            return true
        }

        if (!isEmpty()) {
            clear()
            return true
        }

        element.setAttribute('data-client-invalid', '')
        element.setAttribute('data-invalid', '')
        element.setAttribute('aria-invalid', 'true')
        element.dispatchEvent(
            new CustomEvent('ui-invalid', {
                bubbles: true,
                detail: { message: message || '' },
            }),
        )

        if (focus) {
            const target = typeof focusTarget === 'function' ? focusTarget() : focusTarget
            focusElement(
                target ??
                    element.querySelector(
                        'button:not(:disabled), input:not([type="hidden"]):not(:disabled), [tabindex="0"]',
                    ) ??
                    element,
            )
        }

        return false
    }

    element.__uiValidate = validate

    return {
        validate,
        clear,
        destroy() {
            cleanupBlur()
            if (element.__uiValidate === validate) {
                delete element.__uiValidate
            }
        },
    }
}

export function attachStepValidation(
    ctx,
    { required = false, isEmpty, focusTarget = null, message = '', watchProp = 'value' } = {},
) {
    const validator = bindStepValidation(ctx.$root ?? ctx.$el, {
        required,
        isEmpty,
        focusTarget,
        message,
    })

    if (watchProp && typeof ctx.$watch === 'function') {
        ctx.$watch(watchProp, () => {
            if (!isEmpty()) validator.clear()
        })
    }

    return validator
}
