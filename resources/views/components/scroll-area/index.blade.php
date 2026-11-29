@blaze
@props([
    'orientation' => 'vertical',
])
@php
    $orientation = in_array($orientation, ['vertical', 'horizontal', 'both'], true) ? $orientation : 'vertical';
@endphp
<div
    x-data="uiScrollArea()"
    x-bind:data-fade-top="fadeTop ? '' : null"
    x-bind:data-fade-bottom="fadeBottom ? '' : null"
    x-bind:data-fade-left="fadeLeft ? '' : null"
    x-bind:data-fade-right="fadeRight ? '' : null"
    {{ $attributes->merge(['data-slot' => 'scroll-area', 'data-orientation' => $orientation]) }}
><div x-ref="viewport" data-slot="scroll-area-viewport" x-on:scroll.passive="update()" x-resize="update()">{{ $slot }}</div></div>
