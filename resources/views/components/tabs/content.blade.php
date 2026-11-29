@blaze
@props([
    'value',
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<div
    role="tabpanel"
    tabindex="0"
    x-show="isActive({{ $valJs }})"
    x-cloak
    {{ $attributes->merge(['data-slot' => 'tabs-content', 'data-value' => (string) $value]) }}
>{{ $slot }}</div>
