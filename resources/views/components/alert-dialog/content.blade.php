@blaze
@props([
    'size' => 'sm',
    'status' => null,
])
@aware([
    'align' => 'default',
])
@php
    $resolvedAlign = $align === 'center' ? 'center' : 'default';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'alert-dialog-content',
        size: $size,
        status: $status,
        defaultSize: 'sm',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTAINER,
        extra: [
            'data-align' => $resolvedAlign,
            'role' => 'alertdialog',
            'aria-modal' => 'true',
        ],
    );
@endphp
<dialog
    wire:ignore.self
    x-ref="panel"
    x-trap="open"
    x-bind:aria-labelledby="$id('ui-alert-title')"
    x-bind:aria-describedby="$id('ui-alert-desc')"
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge($meta) }}
>{{ $slot }}</dialog>
