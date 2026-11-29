@blaze
@props([
    'status' => null,
])
@php
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $meta = array_filter([
        'data-slot' => 'timeline-item',
        'data-status' => $statusValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<li {{ $attributes->merge($meta) }}>{{ $slot }}</li>
