@blaze
@props([
    'side' => 'bottom',
    'size' => null,
    'showCloseButton' => false,
    'showHandle' => true,
])
@php
    $resolvedSide = \Esoboy\Ui\Support\UiAttributes::enum($side, ['top', 'right', 'bottom', 'left'], 'bottom');
    $hasHandle = \Esoboy\Ui\Support\UiAttributes::resolveBool($showHandle);
    $hasClose = \Esoboy\Ui\Support\UiAttributes::resolveBool($showCloseButton);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'drawer-content',
        size: $size,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTAINER,
        extra: [
            'data-side' => $resolvedSide,
            'role' => 'dialog',
            'aria-modal' => 'true',
        ],
    );
@endphp
<dialog
    wire:ignore.self
    x-ref="panel"
    x-trap="open"
    x-bind:data-dragging="dragging ? '' : null"
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge($meta) }}
><?php if ($hasHandle && $resolvedSide !== 'top'): ?><div data-slot="drawer-handle" x-on:pointerdown="onPointerDown($event)" x-on:pointermove="onPointerMove($event)" x-on:pointerup="onPointerUp($event)" x-on:pointercancel="onPointerCancel($event)"></div><?php endif; ?>{{ $slot }}<?php if ($hasHandle && $resolvedSide === 'top'): ?><div data-slot="drawer-handle" x-on:pointerdown="onPointerDown($event)" x-on:pointermove="onPointerMove($event)" x-on:pointerup="onPointerUp($event)" x-on:pointercancel="onPointerCancel($event)"></div><?php endif; ?><?php if ($hasClose): ?>@include('ui::partials.dialog-close')<?php endif; ?></dialog>
