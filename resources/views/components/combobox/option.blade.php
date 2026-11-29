@blaze
@props([
    'value',
    'label' => null,
    'keywords' => null,
    'disabled' => false,
])
@php
    $valStr = (string) $value;
    $valJs = \Illuminate\Support\Js::from($value);
    $labelJs = $label !== null ? \Illuminate\Support\Js::from((string) $label) : 'null';
@endphp
<button
    type="button"
    role="option"
    tabindex="-1"
    data-value="{{ $valStr }}"
    @if ($label !== null) data-label="{{ $label }}" @endif
    @if ($keywords !== null) data-keywords="{{ $keywords }}" @endif
    @if ($disabled) disabled data-disabled @endif
    x-bind:aria-selected="String(isSelected({{ $valJs }}))"
    x-on:click="choose({{ $valJs }}, {{ $labelJs }} ?? $el.textContent.trim()); query = ''"
    {{ $attributes->merge(['data-slot' => 'combobox-option']) }}
><span>{{ $slot }}</span><x-ui::icon name="check" size="xs" x-show="isSelected({{ $valJs }})" x-cloak /></button>
