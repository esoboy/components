@blaze(fold: true)
@props([
    'status' => null,
    'state' => null,
])
@php
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $stateValue = in_array($state, ['pending', 'running', 'completed', 'error'], true) ? $state : null;
    if ($stateValue === 'error' && $statusValue === null) {
        $statusValue = 'danger';
    }
    $meta = array_filter([
        'data-slot' => 'trace-line',
        'data-status' => $statusValue,
        'data-state' => $stateValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<span {{ $attributes->merge($meta) }}>{{ $slot }}</span>
