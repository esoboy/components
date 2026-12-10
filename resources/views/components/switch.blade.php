@blaze
@props([
    'size' => 'md',
    'status' => null,
    'checked' => false,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'switch',
        size: $size,
        status: $status,
        extra: [
            'type' => 'checkbox',
            'role' => 'switch',
            'checked' => \Esoboy\Ui\Support\UiAttributes::resolveBool($checked),
        ],
    );
@endphp
<input {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }} />
