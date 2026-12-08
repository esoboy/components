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
    x-bind:aria-selected="String(isSelected({{ $valJs }}))"
    x-on:click="choose({{ $valJs }}, {{ $labelJs }} ?? $el.textContent.trim())"
    {{ $attributes->merge([
        'data-slot' => 'select-option',
        'data-label' => $label !== null ? (string) $label : null,
        'data-keywords' => $keywords !== null ? (string) $keywords : null,
        'disabled' => $disabled ? true : null,
        'data-disabled' => $disabled ? true : null,
    ]) }}
><span>{{ $slot }}</span><x-ui::icon name="check" size="xs" x-show="isSelected({{ $valJs }})" x-cloak /></button>
