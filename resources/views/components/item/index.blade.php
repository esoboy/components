@blaze(fold: true)
@props([
    'variant' => 'default',
    'size' => 'md',
    'href' => null,
])
@php
    $tag = $href !== null ? 'a' : 'div';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'item',
        variant: $variant,
        size: $size,
        defaultVariant: 'default',
        allowedVariants: ['default', 'secondary', 'outline'],
        defaultSize: 'md',
        allowedSizes: ['xs', 'sm', 'md'],
        extra: ['href' => $href],
    );
@endphp
<{{ $tag }} {{ $attributes->merge($meta) }}>{{ $slot }}</{{ $tag }}>
