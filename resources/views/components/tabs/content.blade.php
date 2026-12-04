@blaze
@props([
    'value',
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
    role="tabpanel"
    tabindex="0"
    x-bind:id="$id('ui-tabs') + '-panel-' + {{ $safeIdJs }}"
    x-bind:aria-labelledby="$id('ui-tabs') + '-tab-' + {{ $safeIdJs }}"
    x-show="isActive({{ $valJs }})"
    x-cloak
    {{ $attributes->merge(['data-slot' => 'tabs-content', 'data-value' => (string) $value]) }}
>{{ $slot }}</div>
