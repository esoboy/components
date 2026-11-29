@blaze
@props([
    'href' => null,
    'active' => false,
])
@php
    $meta = array_filter([
        'data-slot' => 'sidebar-menu-sub-button',
        'data-active' => $active ? '' : null,
        'aria-current' => $active ? 'page' : null,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
@if ($href !== null)
    <a href="{{ $href }}" {{ $attributes->merge($meta) }}>{{ $slot }}</a>
@else
    <button type="button" {{ $attributes->merge($meta) }}>{{ $slot }}</button>
@endif
