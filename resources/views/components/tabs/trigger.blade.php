@blaze
@props([
    'value',
    'disabled' => false,
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<div
    role="tab"
    @if ($disabled) data-disabled aria-disabled="true" @endif
    x-bind:id="$id('ui-tabs') + '-tab-' + {{ $valJs }}"
    x-bind:aria-controls="$id('ui-tabs') + '-panel-' + {{ $valJs }}"
    x-on:click="if (!$el.hasAttribute('data-disabled')) select({{ $valJs }})"
    x-on:keydown.enter.prevent="if ($event.target === $el && !$el.hasAttribute('data-disabled')) select({{ $valJs }})"
    x-on:keydown.space.prevent="if ($event.target === $el && !$el.hasAttribute('data-disabled')) select({{ $valJs }})"
    x-bind:aria-selected="String(isActive({{ $valJs }}))"
    x-bind:tabindex="$el.hasAttribute('data-disabled') ? '-1' : (isActive({{ $valJs }}) ? '0' : '-1')"
    x-bind:data-active="isActive({{ $valJs }}) ? '' : null"
    {{ $attributes->merge(['data-slot' => 'tabs-trigger', 'data-value' => (string) $value]) }}
>{{ $slot }}</div>
