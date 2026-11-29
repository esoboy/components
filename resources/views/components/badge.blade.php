@blaze(fold: true)
@props([
    'variant' => 'default',
    'size' => 'md',
    'status' => null,
    'href' => null,
])
@php
    $tag = $href !== null ? 'a' : 'span';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'badge',
        variant: $variant,
        size: $size,
        status: $status,
        defaultVariant: 'default',
        allowedVariants: ['default', 'secondary', 'outline', 'ghost'],
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTROL,
        extra: ['href' => $href],
    );
@endphp
<{{ $tag }} {{ $attributes->merge($meta) }}>{{ $slot }}</{{ $tag }}>
