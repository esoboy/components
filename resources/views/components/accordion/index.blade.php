@blaze
@props([
    'value' => null,
    'multiple' => false,
    'collapsible' => true,
])
@php
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => (bool) $multiple,
        'collapsible' => (bool) $collapsible,
    ]);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'accordion',
    'x-data' => 'uiAccordion('.$config.')',
    'x-modelable' => 'value',
]) }}>{{ $slot }}</div>
