@blaze(fold: true, unsafe: ['slot'])
@props([
    'value',
    'label' => null,
    'disabled' => false,
])
@php
    $strVal = (string) $value;
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $labelText = $label !== null
        ? (string) $label
        : trim(html_entity_decode(
            strip_tags(\Esoboy\Ui\Support\UiAttributes::stripMorphMarkers((string) $slot)),
            ENT_QUOTES | ENT_HTML5,
            'UTF-8',
        ));
    $valJs = \Illuminate\Support\Js::from($strVal);
    $meta = array_filter([
        'data-slot' => 'mentions-item',
        'data-value' => $strVal,
        'data-label' => $labelText,
        'disabled' => $isDisabled ? true : null,
        'data-disabled' => $isDisabled ? true : null,
        'aria-disabled' => $isDisabled ? 'true' : null,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<button
    type="button"
    role="option"
    x-on:mousedown.prevent="pick({{ $valJs }})"
    {{ $attributes->merge($meta) }}
>{{ $hasSlot ? $slot : ($labelText !== '' ? $labelText : $strVal) }}</button>
