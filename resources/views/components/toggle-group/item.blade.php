@blaze
@props([
    'value',
    'disabled' => false,
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<button
    type="button"
    @if ($disabled) disabled @endif
    x-on:click="toggle({{ $valJs }})"
    x-bind:aria-pressed="String(isPressed({{ $valJs }}))"
    x-bind:data-pressed="isPressed({{ $valJs }}) ? '' : null"
    {{ $attributes->merge(['data-slot' => 'toggle-group-item', 'data-value' => (string) $value]) }}
>{{ $slot }}</button>
