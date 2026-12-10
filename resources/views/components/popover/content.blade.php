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
    popover="auto"
    x-on:toggle="onToggle($event)"
    {{ $attributes->merge(['data-slot' => 'popover-content', ...$anchor]) }}
>{{ $slot }}</div>
