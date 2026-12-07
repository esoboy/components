@blaze(fold: true)
@props([
    'variant' => 'default',
    'status' => null,
    'href' => null,
])
@php
    $tag = $href !== null ? 'a' : 'mark';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'marker',
        variant: $variant,
        status: $status,
        defaultVariant: 'default',
        allowedVariants: ['default', 'secondary', 'outline'],
        extra: ['href' => $href],
    );
@endphp
<{{ $tag }} {{ $attributes->merge($meta) }}>{{ $slot }}</{{ $tag }}>
