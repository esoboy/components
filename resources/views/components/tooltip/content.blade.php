@blaze(fold: true)
@props([
    'side' => 'top',
    'align' => 'center',
    'offset' => 6,
])
@php
    $anchor = \Esoboy\Ui\Support\UiAttributes::anchor($side, $align, (int) $offset);
@endphp
<div
    x-ref="panel"
    x-bind:id="$id('ui-tooltip')"
    wire:ignore.self
    popover="manual"
    role="tooltip"
    {{ $attributes->merge(['data-slot' => 'tooltip-content', ...$anchor]) }}
>{{ $slot }}</div>
