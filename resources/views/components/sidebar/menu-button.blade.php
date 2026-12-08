@blaze
@props([
    'href' => null,
    'active' => false,
    'size' => 'md',
    'tooltip' => null,
    'disabled' => false,
])
@php
    $tag = $href !== null ? 'a' : 'button';
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg']);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'sidebar-menu-button',
        size: $sizeValue,
        disabled: (bool) $disabled,
        defaultSize: 'md',
        allowedSizes: ['sm', 'md', 'lg'],
        extra: [
            'data-active' => $active ? '' : null,
            'aria-current' => $active ? 'page' : null,
            'href' => $href !== null && ! $disabled ? $href : null,
            'aria-disabled' => $href !== null && $disabled ? 'true' : null,
            'tabindex' => $href !== null && $disabled ? '-1' : null,
            'type' => $href === null ? 'button' : null,
            'disabled' => $href === null && $disabled ? true : null,
        ],
    );
@endphp
<?php if (is_string($tooltip) && $tooltip !== ''): ?>
    <x-ui::tooltip>
        <x-ui::tooltip.trigger>
            <{{ $tag }} {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</{{ $tag }}>
        </x-ui::tooltip.trigger>
        <x-ui::tooltip.content side="right">{{ $tooltip }}</x-ui::tooltip.content>
    </x-ui::tooltip>
<?php else: ?>
    <{{ $tag }} {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</{{ $tag }}>
<?php endif; ?>
