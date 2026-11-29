@blaze(fold: true)
@props([
    'size' => 'md',
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
@endphp
<div {{ $attributes->merge(['data-slot' => 'input-group', 'data-size' => $resolvedSize, 'role' => 'group']) }}>{{ $slot }}</div>
