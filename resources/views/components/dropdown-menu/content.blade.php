@blaze(fold: true)
@props([
    'side' => 'bottom',
    'align' => 'start',
    'offset' => 6,
])
@php
    $anchor = \Esoboy\Ui\Support\UiAttributes::anchor($side, $align, (int) $offset);
@endphp
<div
    x-ref="panel"
    wire:ignore.self
    popover="auto"
    role="menu"
    tabindex="-1"
    x-on:toggle="onToggle($event)"
    x-on:keydown="onMenuKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'dropdown-menu-content', ...$anchor]) }}
>{{ $slot }}</div>
