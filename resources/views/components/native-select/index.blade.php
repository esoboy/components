@blaze
@props([
    'size' => 'md',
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
        slot: 'native-select',
        size: $size,
        field: $field,
    );
@endphp
<div data-slot="native-select-wrapper" data-size="{{ $meta['data-size'] }}" @if (! empty($meta['data-disabled'])) data-disabled @endif @if (! empty($meta['data-invalid'])) data-invalid @endif><select {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }}>{{ $slot }}</select><x-ui::icon name="chevron-down" size="sm" data-slot="native-select-icon" /></div>
