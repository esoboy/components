@blaze(fold: true)
@props([
    'size' => 'md',
    'striped' => false,
    'hoverable' => true,
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg']);
@endphp
<div data-slot="table-container"><table {{ $attributes->merge([
    'data-slot' => 'table',
    'data-size' => $resolvedSize,
    'data-striped' => $striped ? true : null,
    'data-hoverable' => $hoverable ? true : null,
]) }}>{{ $slot }}</table></div>
