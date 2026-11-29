@blaze(fold: true)
@props([
    'name',
    'size' => 'md',
    'strokeWidth' => 2,
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::MEDIA);
    $svg = \Esoboy\Ui\Support\Icons::svg((string) $name);
    $labeled = $attributes->has('aria-label') || $attributes->has('aria-labelledby');
@endphp
<svg
    {{ $attributes->merge([
        'data-slot' => 'icon',
        'data-size' => $resolvedSize,
        'xmlns' => 'http://www.w3.org/2000/svg',
        'viewBox' => '0 0 24 24',
        'fill' => 'none',
        'stroke' => 'currentColor',
        'stroke-width' => (string) $strokeWidth,
        'stroke-linecap' => 'round',
        'stroke-linejoin' => 'round',
        'aria-hidden' => $labeled ? null : 'true',
        'role' => $labeled ? 'img' : null,
    ]) }}
>{!! $svg ?? '' !!}</svg>
