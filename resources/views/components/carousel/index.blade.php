@blaze
@props([
    'orientation' => 'horizontal',
    'loop' => false,
    'autoplay' => false,
    'interval' => 5000,
])
@php
    $dir = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $config = \Illuminate\Support\Js::from([
        'orientation' => $dir,
        'loop' => (bool) $loop,
        'autoplay' => (bool) $autoplay,
        'interval' => (int) $interval,
    ]);
@endphp
<div
    x-data="uiCarousel({{ $config }})"
    x-on:keydown="onKeydown($event)"
    x-on:mouseenter="stopAutoplay()"
    x-on:mouseleave="autoplay && startAutoplay()"
    role="region"
    aria-roledescription="carousel"
    aria-label="{{ __('ui::ui.carousel') }}"
    {{ $attributes->merge(['data-slot' => 'carousel', 'data-orientation' => $dir]) }}
>
    {{ $slot }}
</div>
