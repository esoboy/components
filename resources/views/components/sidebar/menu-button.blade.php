@blaze
@props([
    'href' => null,
    'active' => false,
    'size' => 'md',
    'tooltip' => null,
    'disabled' => false,
])
@php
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
        ],
    );
@endphp
@if (is_string($tooltip) && $tooltip !== '')
    <x-ui::tooltip>
        <x-ui::tooltip.trigger>
            @if ($href !== null)
                <a @if ($disabled) aria-disabled="true" tabindex="-1" @else href="{{ $href }}" @endif {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</a>
            @else
                <button type="button" @if ($disabled) disabled @endif {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</button>
            @endif
        </x-ui::tooltip.trigger>
        <x-ui::tooltip.content side="right">{{ $tooltip }}</x-ui::tooltip.content>
    </x-ui::tooltip>
@elseif ($href !== null)
    <a @if ($disabled) aria-disabled="true" tabindex="-1" @else href="{{ $href }}" @endif {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</a>
@else
    <button type="button" @if ($disabled) disabled @endif {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</button>
@endif
