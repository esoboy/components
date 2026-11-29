@blaze
@props([
    'side' => 'right',
    'size' => 'sm',
    'showCloseButton' => true,
])
@php
    $side = in_array($side, ['top', 'right', 'bottom', 'left'], true) ? $side : 'right';
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'sm', \Esoboy\Ui\Support\ComponentSize::CONTAINER);
@endphp
<dialog
    wire:ignore.self
    x-ref="panel"
    x-trap="open"
    x-bind:aria-labelledby="$id('ui-sheet-title')"
    x-bind:aria-describedby="$id('ui-sheet-desc')"
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge(['data-slot' => 'sheet-content', 'data-side' => $side, 'data-size' => $resolvedSize, 'role' => 'dialog', 'aria-modal' => 'true']) }}
>{{ $slot }}@if ($showCloseButton)<x-ui::button variant="ghost" size="icon-sm" data-dismiss x-on:click="hide()" :aria-label="__('ui::ui.close')"><x-ui::icon name="x" size="sm" /></x-ui::button>@endif</dialog>
