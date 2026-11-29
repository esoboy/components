@blaze
@props([
    'type' => 'text',
    'size' => 'md',
    'value' => null,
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
        slot: 'input',
        size: $size,
        field: $field,
        extra: ['type' => $type],
    );
    if ($value !== null && $type !== 'password' && $type !== 'file' && ! \Esoboy\Ui\Support\FormControl::hasWireModel($attributes)) {
        $meta['value'] = (string) $value;
    }
@endphp
<input {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }} />
