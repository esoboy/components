@blaze(fold: true)
@props([
    'size' => 'md',
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg']);
@endphp
<div {{ $attributes->merge(['data-slot' => 'card', 'data-size' => $resolvedSize]) }}>{{ $slot }}</div>
