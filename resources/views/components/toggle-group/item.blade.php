@blaze
@props([
    'value',
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $isDisabled = $attributes->has('disabled')
        ? \Esoboy\Ui\Support\UiAttributes::resolveBool($attributes->get('disabled'))
        : ($field?->disabled ?? false);
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<button
    type="button"
    x-bind:disabled="disabled || {{ $isDisabled ? 'true' : 'false' }}"
    x-on:click="toggle({{ $valJs }})"
    x-bind:aria-pressed="String(isPressed({{ $valJs }}))"
    x-bind:data-pressed="isPressed({{ $valJs }}) ? '' : null"
    {{ $attributes->except(['disabled'])->merge([
        'data-slot' => 'toggle-group-item',
        'data-value' => (string) $value,
        'disabled' => $isDisabled ? true : null,
    ]) }}
>{{ $slot }}</button>
