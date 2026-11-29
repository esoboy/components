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
    role="option"
    tabindex="-1"
    data-value="{{ $iconName }}"
    data-label="{{ $labelStr }}"
    title="{{ $labelStr }}"
    aria-label="{{ $labelStr }}"
    @if ($disabled) disabled data-disabled @endif
    x-bind:aria-selected="String(isSelected({{ $valJs }}))"
    x-on:click="choose({{ $valJs }}, {{ $labelJs }})"
    {{ $attributes->merge(['data-slot' => 'icon-select-option']) }}
><x-ui::icon :name="$iconName" size="md" /></button>
