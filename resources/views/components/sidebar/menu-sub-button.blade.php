@blaze(fold: true)
@props([
    'href' => null,
    'active' => false,
    'disabled' => false,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'sidebar-menu-sub-button',
        disabled: (bool) $disabled,
        extra: [
            'data-active' => $active ? '' : null,
            'aria-current' => $active ? 'page' : null,
        ],
    );
@endphp
@if ($href !== null)
    <a @if ($disabled) aria-disabled="true" tabindex="-1" @else href="{{ $href }}" @endif {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</a>
@else
    <button type="button" @if ($disabled) disabled @endif {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</button>
@endif
