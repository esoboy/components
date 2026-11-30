@blaze(fold: true)
@props([
    'variant' => 'default',
])
@php
    $resolvedVariant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'line']);
@endphp
<div
    role="tablist"
    x-bind:aria-orientation="orientation"
    x-on:keydown="onListKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'tabs-list', 'data-variant' => $resolvedVariant]) }}
>{{ $slot }}</div>
