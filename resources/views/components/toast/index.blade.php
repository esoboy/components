@blaze(fold: true)
@props([
    'variant' => 'default',
    'status' => null,
])
@php
    $resolvedStatus = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $role = in_array($resolvedStatus, ['danger', 'warning'], true) ? 'alert' : 'status';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'toast',
        variant: $variant,
        status: $resolvedStatus,
        defaultVariant: 'default',
        allowedVariants: ['default', 'soft', 'outline'],
        extra: ['role' => $role],
    );
@endphp
<div {{ $attributes->merge($meta) }}>{{ $slot }}</div>
