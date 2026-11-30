@blaze
@props([
    'type' => 'text',
    'size' => 'md',
    'value' => null,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'input',
        size: $size,
        extra: ['type' => $type],
    );
    if ($value !== null && $type !== 'password' && $type !== 'file' && ! \Esoboy\Ui\Support\FormControl::hasWireModel($attributes)) {
        $meta['value'] = (string) $value;
    }
@endphp
<input {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }} />
