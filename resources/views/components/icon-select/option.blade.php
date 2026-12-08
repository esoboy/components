@blaze
@props([
    'name',
    'label' => null,
    'disabled' => false,
])
@php
    $iconName = (string) $name;
    $valJs = \Illuminate\Support\Js::from($iconName);
    $labelStr = (string) ($label ?? $iconName);
    $labelJs = \Illuminate\Support\Js::from($labelStr);
@endphp
<button
    type="button"
    data-value="{{ $iconName }}"
    data-label="{{ $labelStr }}"
    title="{{ $labelStr }}"
    x-bind:aria-selected="String(isSelected({{ $valJs }}))"
    x-on:click="choose({{ $valJs }}, {{ $labelJs }})"
    {{ $attributes->merge([
        'data-slot' => 'icon-select-option',
        'role' => 'option',
        'tabindex' => '-1',
        'aria-label' => $labelStr,
        'disabled' => $disabled ? true : null,
        'data-disabled' => $disabled ? true : null,
    ]) }}
><x-ui::icon :name="$iconName" size="md" /></button>
