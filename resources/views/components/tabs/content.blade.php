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
    x-bind:id="$id('ui-tabs') + '-panel-' + {{ $valJs }}"
    x-bind:aria-labelledby="$id('ui-tabs') + '-tab-' + {{ $valJs }}"
    x-show="isActive({{ $valJs }})"
    x-cloak
    {{ $attributes->merge(['data-slot' => 'tabs-content', 'data-value' => (string) $value]) }}
>{{ $slot }}</div>
