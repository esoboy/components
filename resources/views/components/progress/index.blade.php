@blaze(fold: true, unsafe: ['slot'])
@props([
    'value' => null,
    'max' => 100,
    'size' => 'md',
    'status' => null,
])
@php
    $max = max(1, (float) $max);
    $indeterminate = $value === null;
    $clamped = $indeterminate ? 0.0 : max(0.0, min($max, (float) $value));
    $percent = $indeterminate ? 0.0 : round(($clamped / $max) * 100, 2);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'progress',
        size: $size,
        status: $status,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTROL,
        extra: [
            'role' => 'progressbar',
            'aria-valuemin' => '0',
            'aria-valuemax' => (string) $max,
            'aria-valuenow' => $indeterminate ? null : (string) $clamped,
            'data-indeterminate' => $indeterminate ? true : null,
        ],
    );
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $indicatorAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'data-slot' => 'progress-indicator',
        'style' => $indeterminate ? null : 'transform: translateX(-'.(100 - $percent).'%)',
    ]);
@endphp
<div {{ $attributes->merge($meta) }}><?php if ($hasSlot): ?><div data-slot="progress-header">{{ $slot }}</div><?php endif; ?><div data-slot="progress-track"><div {{ $indicatorAttrs }}></div></div></div>
