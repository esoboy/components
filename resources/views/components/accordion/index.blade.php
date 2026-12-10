@blaze(fold: true)
@props([
    'value' => null,
    'multiple' => false,
    'collapsible' => true,
])
@php
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple),
        'collapsible' => \Esoboy\Ui\Support\UiAttributes::resolveBool($collapsible),
    ]);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'accordion',
    'x-data' => 'uiAccordion('.$config.')',
    'x-modelable' => 'value',
]) }}>{{ $slot }}</div>
