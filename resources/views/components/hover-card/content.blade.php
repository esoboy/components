@blaze(fold: true)
@props([
    'side' => 'bottom',
    'align' => 'center',
    'offset' => 8,
])
@php
    $anchor = \Esoboy\Ui\Support\UiAttributes::anchor($side, $align, (int) $offset);
@endphp
<div
    x-ref="panel"
    wire:ignore.self
    popover="manual"
    x-on:pointerenter="show()"
    x-on:pointerleave="scheduleClose()"
    x-on:focusin="show()"
    x-on:focusout="scheduleClose()"
    {{ $attributes->merge(['data-slot' => 'hover-card-content', ...$anchor]) }}
>{{ $slot }}</div>
