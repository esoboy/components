@blaze
@props([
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
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge(['data-slot' => 'drawer-content', 'data-side' => $resolvedSide, 'role' => 'dialog', 'aria-modal' => 'true']) }}
><?php if ($showHandle && ($resolvedSide === 'bottom' || $resolvedSide === 'top')): ?><div data-slot="drawer-handle" x-on:pointerdown="onPointerDown($event)" x-on:pointermove="onPointerMove($event)" x-on:pointerup="onPointerUp($event)" x-on:pointercancel="onPointerCancel($event)"></div><?php endif; ?>{{ $slot }}</dialog>
