@blaze(fold: true, unsafe: ['style'])
@props([
    'src' => null,
    'alt' => '',
    'fit' => 'cover',
    'radius' => 'md',
    'ratio' => null,
])
@php
    $fit = in_array($fit, ['cover', 'contain', 'fill', 'none', 'scale-down'], true) ? $fit : 'cover';
    $radius = in_array($radius, ['none', 'sm', 'md', 'lg', 'full'], true) ? $radius : 'md';
    $callerStyle = is_string($attributes->get('style')) ? trim($attributes->get('style')) : '';
    $ratioStyle = $ratio !== null ? 'aspect-ratio: '.$ratio.';' : '';
    $mergedStyle = trim(implode(' ', array_filter([$ratioStyle, $callerStyle])));
@endphp
<img {{ $attributes->except(['style'])->merge([
    'data-slot' => 'image',
    'data-fit' => $fit,
    'data-radius' => $radius,
    'src' => $src,
    'alt' => $alt,
    'style' => $mergedStyle !== '' ? $mergedStyle : null,
]) }} />
