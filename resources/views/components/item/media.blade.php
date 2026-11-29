@blaze(fold: true)
@props([
    'variant' => 'default',
])
@php
    $resolvedVariant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'icon', 'image']);
@endphp
<div {{ $attributes->merge(['data-slot' => 'item-media', 'data-variant' => $resolvedVariant]) }}>{{ $slot }}</div>
