@blaze
@props([
    'size' => 'md',
    'status' => null,
    'orientation' => 'vertical',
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
    $orientation = $orientation === 'horizontal' ? 'horizontal' : 'vertical';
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
        slot: 'radio-group',
        size: $size,
        status: $status,
        disabled: (bool) $disabled,
        field: $field,
        extra: [
            'role' => 'radiogroup',
            'data-orientation' => $orientation,
        ],
    );
    unset($meta['id'], $meta['name'], $meta['disabled'], $meta['required']);
@endphp
<div {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'disabled', 'required'])->merge($meta) }}>{{ $slot }}</div>
