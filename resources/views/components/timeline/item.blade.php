@blaze(fold: true)
@props([
    'status' => null,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(slot: 'timeline-item', status: $status);
@endphp
<li {{ $attributes->merge($meta) }}>{{ $slot }}</li>
