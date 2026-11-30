@blaze(fold: true)
@props([
    'size' => 'md',
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'rich-text',
        size: $size,
        defaultSize: 'md',
        allowedSizes: ['sm', 'md', 'lg'],
    );
@endphp
<div {{ $attributes->merge($meta) }}>
    {{ $slot }}
</div>
