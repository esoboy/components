@blaze
@props([
    'size' => 'md',
    'showCloseButton' => true,
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTAINER);
@endphp
<dialog
    wire:ignore.self
    x-ref="panel"
    x-trap="open"
    x-bind:aria-labelledby="$id('ui-dialog-title')"
    x-bind:aria-describedby="$id('ui-dialog-desc')"
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge(['data-slot' => 'dialog-content', 'data-size' => $resolvedSize, 'role' => 'dialog', 'aria-modal' => 'true']) }}
>{{ $slot }}@if ($showCloseButton)<x-ui::button variant="ghost" size="icon-sm" data-dismiss x-on:click="hide()" :aria-label="__('ui::ui.close')"><x-ui::icon name="x" size="sm" /></x-ui::button>@endif</dialog>
