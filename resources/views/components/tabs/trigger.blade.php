@blaze
@props([
    'value',
    'disabled' => false,
])
@php
    $rawVal = (string) $value;
    $valJs = \Illuminate\Support\Js::from($rawVal);
    $safeId = trim((string) preg_replace('/[^a-zA-Z0-9_-]+/', '-', $rawVal), '-');
    if ($safeId === '' || $safeId !== $rawVal) {
        $safeId = ($safeId !== '' ? $safeId.'-' : '').substr(md5($rawVal), 0, 8);
    }
    $safeIdJs = \Illuminate\Support\Js::from($safeId);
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
        'data-value' => (string) $value,
        'data-disabled' => $disabled ? true : null,
        'aria-disabled' => $disabled ? 'true' : null,
    ]) }}
>{{ $slot }}</div>
