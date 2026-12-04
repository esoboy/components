@blaze
@props([
    'value',
    'disabled' => false,
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<div
    x-id="['ui-accordion']"
    {{ $attributes->merge([
    'data-slot' => 'accordion-item',
    'data-value' => (string) $value,
    'data-disabled' => $disabled ? true : null,
    'x-bind:data-open' => "isOpen({$valJs}) ? '' : null",
    'x-bind:data-closed' => "!isOpen({$valJs}) ? '' : null",
]) }}>{{ $slot }}</div>
