@blaze(fold: true)
@props([
    'value',
    'disabled' => false,
])
@php
    $rawVal = (string) $value;
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $valJs = \Illuminate\Support\Js::from($rawVal);
    $safeIdJs = \Illuminate\Support\Js::from(\Esoboy\Ui\Support\DomId::tab($rawVal));
@endphp
<div
    role="tab"
    x-bind:id="$id('ui-tabs') + '-tab-' + {{ $safeIdJs }}"
    x-bind:aria-controls="$id('ui-tabs') + '-panel-' + {{ $safeIdJs }}"
    x-on:click="if (!$el.hasAttribute('data-disabled')) select({{ $valJs }})"
    x-on:keydown.enter.prevent="if ($event.target === $el && !$el.hasAttribute('data-disabled')) select({{ $valJs }})"
    x-on:keydown.space.prevent="if ($event.target === $el && !$el.hasAttribute('data-disabled')) select({{ $valJs }})"
    x-bind:aria-selected="String(isActive({{ $valJs }}))"
    x-bind:tabindex="$el.hasAttribute('data-disabled') ? '-1' : (isActive({{ $valJs }}) ? '0' : '-1')"
    x-bind:data-active="isActive({{ $valJs }}) ? '' : null"
    {{ $attributes->merge([
        'data-slot' => 'tabs-trigger',
        'data-value' => $rawVal,
        'data-disabled' => $isDisabled ? true : null,
        'aria-disabled' => $isDisabled ? 'true' : null,
    ]) }}
>{{ $slot }}</div>
