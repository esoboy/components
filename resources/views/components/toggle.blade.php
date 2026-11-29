@blaze
@props([
    'variant' => 'default',
    'size' => 'md',
    'pressed' => false,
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'toggle',
        size: $size,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::BUTTON,
        disabled: (bool) $disabled,
        field: $field,
        extra: [
            'data-variant' => \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'outline']),
            'type' => 'button',
        ],
    );
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    unset($meta['name'], $meta['required']);
    if ($isRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
    $config = \Illuminate\Support\Js::from([
        'pressed' => (bool) $pressed,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<button
    x-data="uiToggle({{ $config }})"
    x-modelable="pressed"
    x-on:click="toggle()"
    x-bind:aria-pressed="String(pressed)"
    x-bind:data-pressed="pressed ? '' : null"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required'])->merge($meta) }}
>{{ $slot }}</button>
