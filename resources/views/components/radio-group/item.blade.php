@blaze
@props([
    'value' => null,
    'checked' => false,
])
@aware([
    'name' => null,
    'size' => 'md',
    'status' => null,
    'id' => null,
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
        slot: 'radio-group-item',
        size: $size,
        status: $status,
        field: $field,
        extra: [
            'type' => 'radio',
            'value' => $value !== null ? (string) $value : null,
            'checked' => (bool) $checked,
        ],
    );
    if (! isset($meta['name']) && ! $attributes->has('name')) {
        $radioName = $field?->name ?? \Esoboy\Ui\Support\FormControl::modelPath($attributes);
        if (is_string($radioName) && $radioName !== '') {
            $meta['name'] = $radioName;
        }
    }
    if (! $attributes->has('id')) {
        unset($meta['id']);
    }
@endphp
<input {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }} />
