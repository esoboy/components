@blaze(fold: true)
@props([
    'variant' => 'default',
])
@php
    $resolvedVariant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'label']);
@endphp
<legend {{ $attributes->merge(['data-slot' => 'field-legend', 'data-variant' => $resolvedVariant]) }}>{{ $slot }}</legend>
