@blaze(fold: true)
@props([
    'value',
])
@php
    $rawVal = (string) $value;
    $valJs = \Illuminate\Support\Js::from($rawVal);
    $safeIdJs = \Illuminate\Support\Js::from(\Esoboy\Ui\Support\DomId::tab($rawVal));
@endphp
<div
    role="tabpanel"
    tabindex="0"
    x-bind:id="$id('ui-tabs') + '-panel-' + {{ $safeIdJs }}"
    x-bind:aria-labelledby="$id('ui-tabs') + '-tab-' + {{ $safeIdJs }}"
    x-show="isActive({{ $valJs }})"
    x-cloak
    {{ $attributes->merge(['data-slot' => 'tabs-content', 'data-value' => $rawVal]) }}
>{{ $slot }}</div>
