@blaze
@props([
    'size' => 'md',
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg']);
@endphp
<div {{ $attributes->merge(['data-slot' => 'rich-text', 'data-size' => $sizeValue]) }}>
    {{ $slot }}
</div>
