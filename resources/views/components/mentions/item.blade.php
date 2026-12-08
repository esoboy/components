@blaze
@props([
    'value',
    'label' => null,
    'disabled' => false,
])
@php
    $strVal = (string) $value;
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $labelText = $label !== null
        ? (string) $label
        : trim(strip_tags(\Esoboy\Ui\Support\UiAttributes::stripMorphMarkers((string) $slot)));
    $valJs = \Illuminate\Support\Js::from($strVal);
    $meta = array_filter([
        'data-slot' => 'mentions-item',
        'data-value' => $strVal,
        'data-label' => $labelText,
        'disabled' => $disabled ? true : null,
        'data-disabled' => $disabled ? '' : null,
        'aria-disabled' => $disabled ? 'true' : null,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<button
    type="button"
    role="option"
    x-on:mousedown.prevent="pick({{ $valJs }})"
    {{ $attributes->merge($meta) }}
>{{ $hasSlot ? $slot : ($labelText !== '' ? $labelText : $strVal) }}</button>
