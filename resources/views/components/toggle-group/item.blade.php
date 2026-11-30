@blaze
@props([
    'value',
])
@aware([
    'disabled' => false,
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $rawOwnDisabled = $attributes->get('disabled');
    $ownDisabled = $attributes->has('disabled')
        && $rawOwnDisabled !== false
        && $rawOwnDisabled !== null
        && ! (is_string($rawOwnDisabled) && strtolower(trim($rawOwnDisabled)) === 'false');
    $isDisabled = $ownDisabled || (bool) $disabled || ($field?->disabled ?? false);
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<button
    type="button"
    @if ($isDisabled) disabled @endif
    x-bind:disabled="disabled || {{ $isDisabled ? 'true' : 'false' }}"
    x-on:click="toggle({{ $valJs }})"
    x-bind:aria-pressed="String(isPressed({{ $valJs }}))"
    x-bind:data-pressed="isPressed({{ $valJs }}) ? '' : null"
    {{ $attributes->except(['disabled'])->merge(['data-slot' => 'toggle-group-item', 'data-value' => (string) $value]) }}
>{{ $slot }}</button>
