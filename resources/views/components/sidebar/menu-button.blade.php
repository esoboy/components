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
    $isActive = \Esoboy\Ui\Support\UiAttributes::resolveBool($active);
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'sidebar-menu-button',
        size: $size,
        disabled: $isDisabled,
        defaultSize: 'md',
        allowedSizes: ['sm', 'md', 'lg'],
        extra: [
            'data-active' => $isActive ? true : null,
            'aria-current' => $isActive ? 'page' : null,
            'href' => $href !== null && ! $isDisabled ? $href : null,
            'aria-disabled' => $href !== null && $isDisabled ? 'true' : null,
            'tabindex' => $href !== null && $isDisabled ? '-1' : null,
            'type' => $href === null ? 'button' : null,
            'disabled' => $href === null && $isDisabled ? true : null,
        ],
    );
    $hasTooltip = is_string($tooltip) && $tooltip !== '';
    $tooltipAttrs = $hasTooltip ? $attributes->only(['wire:key']) : null;
    $buttonAttrs = $hasTooltip ? $attributes->except(['disabled', 'wire:key'])->merge($meta) : $attributes->except(['disabled'])->merge($meta);
@endphp
<?php if ($hasTooltip): ?>
    <x-ui::tooltip {{ $tooltipAttrs }}>
        <x-ui::tooltip.trigger>
            <{{ $tag }} {{ $buttonAttrs }}>{{ $slot }}</{{ $tag }}>
        </x-ui::tooltip.trigger>
        <x-ui::tooltip.content side="right">{{ $tooltip }}</x-ui::tooltip.content>
    </x-ui::tooltip>
<?php else: ?>
    <{{ $tag }} {{ $buttonAttrs }}>{{ $slot }}</{{ $tag }}>
<?php endif; ?>
