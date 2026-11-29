@blaze(fold: true)
@props([
    'level' => 2,
    'size' => null,
])
@php
    $level = max(1, min(6, (int) $level));
    $defaultSize = match ($level) {
        1 => '3xl',
        2 => '2xl',
        3 => 'xl',
        4 => 'lg',
        5 => 'md',
        default => 'sm',
    };
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'heading',
        size: $size,
        defaultSize: $defaultSize,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::TYPOGRAPHY,
        extra: ['data-level' => (string) $level],
    );
@endphp
<h{{ $level }} {{ $attributes->merge($meta) }}>{{ $slot }}</h{{ $level }}>
