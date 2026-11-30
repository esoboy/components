@blaze(fold: true)
@props([
    'variant' => 'default',
    'status' => null,
    'href' => null,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'marker',
        variant: $variant,
        status: $status,
        defaultVariant: 'default',
        allowedVariants: ['default', 'secondary', 'outline'],
    );
@endphp
@if ($href !== null)
    <a href="{{ $href }}" {{ $attributes->merge($meta) }}>{{ $slot }}</a>
@else
    <mark {{ $attributes->merge($meta) }}>{{ $slot }}</mark>
@endif
