@blaze
@props([
    'side' => null,
    'showHandle' => true,
])
@aware([
    'side' => 'bottom',
])
@php
    $resolvedSide = in_array($side, ['top', 'right', 'bottom', 'left'], true) ? $side : 'bottom';
@endphp
<dialog
    wire:ignore.self
    x-ref="panel"
    x-trap="open"
    x-bind:data-dragging="dragging ? '' : null"
    x-bind:aria-labelledby="$id('ui-drawer-title')"
    x-bind:aria-describedby="$id('ui-drawer-desc')"
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge(['data-slot' => 'drawer-content', 'data-side' => $resolvedSide, 'role' => 'dialog', 'aria-modal' => 'true']) }}
>@if ($showHandle && ($resolvedSide === 'bottom' || $resolvedSide === 'top'))<div data-slot="drawer-handle" x-on:pointerdown="onPointerDown($event)" x-on:pointermove="onPointerMove($event)" x-on:pointerup="onPointerUp()" x-on:pointercancel="onPointerUp()"></div>@endif{{ $slot }}</dialog>
