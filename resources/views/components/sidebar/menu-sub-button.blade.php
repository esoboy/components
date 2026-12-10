@blaze(fold: true)
@props([
    'href' => null,
    'active' => false,
    'disabled' => false,
])
@php
    $tag = $href !== null ? 'a' : 'button';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'sidebar-menu-sub-button',
        disabled: \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled),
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
<{{ $tag }} {{ $attributes->except(['disabled'])->merge($meta) }}>{{ $slot }}</{{ $tag }}>
