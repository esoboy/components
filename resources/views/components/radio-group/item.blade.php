@blaze
@props([
    'value' => null,
    'checked' => false,
])
@aware([
    'name' => null,
    'size' => 'md',
    'status' => null,
    'disabled' => false,
    'required' => false,
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'radio-group-item',
        size: $size,
        status: $status,
        disabled: \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled),
        field: $field,
        fieldName: is_string($name) && $name !== '' ? $name : null,
        fieldRequired: \Esoboy\Ui\Support\UiAttributes::resolveBool($required),
        extra: [
            'type' => 'radio',
            'value' => $value !== null ? (string) $value : null,
            'checked' => \Esoboy\Ui\Support\UiAttributes::resolveBool($checked),
        ],
    );
    if (! isset($meta['name']) && ! $attributes->has('name')) {
        $radioName = $field?->name ?? (is_string($name) && $name !== '' ? $name : null) ?? \Esoboy\Ui\Support\FormControl::modelPath($attributes);
        if (is_string($radioName) && $radioName !== '') {
            $meta['name'] = $radioName;
        }
    }
    if (! $attributes->has('id')) {
        unset($meta['id']);
    }
@endphp
<input {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }} />
