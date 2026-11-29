@blaze
@props([
    'variant' => 'default',
    'status' => null,
    'href' => null,
])
@php
    $variantValue = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'secondary', 'outline']);
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $meta = array_filter([
        'data-slot' => 'marker',
        'data-variant' => $variantValue,
        'data-status' => $statusValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
@if ($href !== null)
    <a href="{{ $href }}" {{ $attributes->merge($meta) }}>{{ $slot }}</a>
@else
    <mark {{ $attributes->merge($meta) }}>{{ $slot }}</mark>
@endif
