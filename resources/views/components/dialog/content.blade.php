@blaze
@props([
    'size' => 'md',
    'showCloseButton' => true,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'dialog-content',
        size: $size,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTAINER,
        extra: [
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
