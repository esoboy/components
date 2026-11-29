@blaze(fold: true)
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
    $style = $ratio !== null ? 'aspect-ratio: '.$ratio.';' : null;
@endphp
<img {{ $attributes->merge([
    'data-slot' => 'image',
    'data-fit' => $fit,
    'data-radius' => $radius,
    'src' => $src,
    'alt' => $alt,
    'style' => $style,
]) }} />
