@blaze(fold: true)
@props([
    'variant' => 'default',
])
@php
    $resolvedVariant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'icon']);
@endphp
<div {{ $attributes->merge(['data-slot' => 'empty-media', 'data-variant' => $resolvedVariant]) }}>{{ $slot }}</div>
