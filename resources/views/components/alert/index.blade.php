@blaze(fold: true)
@props([
    'variant' => 'default',
    'status' => null,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'alert',
        variant: $variant,
        status: $status,
        defaultVariant: 'default',
        allowedVariants: ['default', 'soft', 'outline'],
        extra: ['role' => 'alert'],
    );
@endphp
<div {{ $attributes->merge($meta) }}>{{ $slot }}</div>
