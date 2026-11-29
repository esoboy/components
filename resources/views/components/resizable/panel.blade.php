@blaze
@props([
    'defaultSize' => null,
    'minSize' => 10,
    'maxSize' => 90,
])
@php
    $meta = array_filter([
        'data-slot' => 'resizable-panel',
        'data-default-size' => $defaultSize !== null ? (string) $defaultSize : null,
        'data-min-size' => (string) $minSize,
        'data-max-size' => (string) $maxSize,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<div {{ $attributes->merge($meta) }}>{{ $slot }}</div>
