@blaze
@props([
    'length' => 6,
    'separatorAfter' => null,
    'pattern' => 'numeric',
    'value' => '',
    'label' => null,
])
@aware([
    'id' => null,
    'name' => null,
    'errorKey' => null,
    'errorBag' => 'default',
    'invalid' => null,
    'disabled' => false,
    'required' => false,
])
@php
    $length = max(1, min(12, (int) $length));
    $splitAt = $separatorAfter !== null ? max(1, min($length - 1, (int) $separatorAfter)) : null;
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'input-otp', field: $field);
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'length' => $length,
        'pattern' => $pattern,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $codeLabel = $label ?? __('ui::ui.code');
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
@endphp
<div
    x-data="uiInputOtp({{ $config }})"
    x-modelable="value"
    role="group"
    aria-label="{{ $codeLabel }}"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    <div data-slot="input-otp-group">
        @for ($i = 0; $i < ($splitAt ?? $length); $i++)
            <input
                type="text"
                inputmode="{{ $pattern === 'numeric' ? 'numeric' : 'text' }}"
                autocomplete="{{ $i === 0 ? 'one-time-code' : 'off' }}"
                maxlength="1"
                @if ($isDisabled) disabled @endif
                aria-label="{{ __('ui::ui.code_position', ['label' => $codeLabel, 'current' => $i + 1, 'total' => $length]) }}"
                x-bind:value="charAt({{ $i }})"
                x-on:input="onInput({{ $i }}, $event)"
                x-on:keydown="onKeydown({{ $i }}, $event)"
                x-on:paste="onPaste($event)"
                data-slot="input-otp-slot"
            />
        @endfor
    </div>
    @if ($splitAt !== null)
        <span data-slot="input-otp-separator" aria-hidden="true"><x-ui::icon name="minus" size="sm" /></span>
        <div data-slot="input-otp-group">
            @for ($i = $splitAt; $i < $length; $i++)
                <input
                    type="text"
                    inputmode="{{ $pattern === 'numeric' ? 'numeric' : 'text' }}"
                    autocomplete="off"
                    maxlength="1"
                    @if ($isDisabled) disabled @endif
                    aria-label="{{ __('ui::ui.code_position', ['label' => $codeLabel, 'current' => $i + 1, 'total' => $length]) }}"
                    x-bind:value="charAt({{ $i }})"
                    x-on:input="onInput({{ $i }}, $event)"
                    x-on:keydown="onKeydown({{ $i }}, $event)"
                    x-on:paste="onPaste($event)"
                    data-slot="input-otp-slot"
                />
            @endfor
        </div>
    @endif
</div>
