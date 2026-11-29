@blaze
@props([
    'href' => null,
    'active' => false,
    'size' => 'md',
    'tooltip' => null,
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg']);
    $meta = array_filter([
        'data-slot' => 'sidebar-menu-button',
        'data-size' => $sizeValue,
        'data-active' => $active ? '' : null,
        'aria-current' => $active ? 'page' : null,
        'title' => $tooltip,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
@if ($href !== null)
    <a href="{{ $href }}" {{ $attributes->merge($meta) }}>{{ $slot }}</a>
@else
    <button type="button" {{ $attributes->merge($meta) }}>{{ $slot }}</button>
@endif
