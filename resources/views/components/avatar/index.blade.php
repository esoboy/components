@blaze(fold: true)
@props([
    'size' => 'md',
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::MEDIA);
@endphp
<span {{ $attributes->merge(['data-slot' => 'avatar', 'data-size' => $resolvedSize]) }}>{{ $slot }}</span>
