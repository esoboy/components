@blaze
@props([
    'side' => 'right',
    'size' => 'sm',
    'showCloseButton' => true,
])
@php
    $resolvedSide = \Esoboy\Ui\Support\UiAttributes::enum($side, ['top', 'right', 'bottom', 'left'], 'right');
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'sheet-content',
        size: $size,
        defaultSize: 'sm',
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
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge($meta) }}
>{{ $slot }}<?php if ($showCloseButton): ?>@include('ui::partials.dialog-close')<?php endif; ?></dialog>
