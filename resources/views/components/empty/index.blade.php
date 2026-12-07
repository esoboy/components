@blaze(fold: true)
@props([
    'border' => false,
])
@php
    $hasBorder = \Esoboy\Ui\Support\UiAttributes::resolveBool($border);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'empty',
    'data-border' => $hasBorder ? true : null,
]) }}>{{ $slot }}</div>
