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
        'loop' => \Esoboy\Ui\Support\UiAttributes::resolveBool($loop),
        'autoplay' => \Esoboy\Ui\Support\UiAttributes::resolveBool($autoplay),
        'interval' => (int) $interval,
    ]);
@endphp
<div
    x-data="uiCarousel({{ $config }})"
    x-on:keydown="onKeydown($event)"
    x-on:mouseenter="stopAutoplay()"
    x-on:mouseleave="autoplay && startAutoplay()"
    x-on:focusin="stopAutoplay()"
    x-on:focusout="if (!$el.contains($event.relatedTarget) && autoplay) startAutoplay()"
    {{ $attributes->merge([
        'data-slot' => 'carousel',
        'data-orientation' => $dir,
        'role' => 'region',
        'aria-roledescription' => __('ui::ui.carousel'),
        'aria-label' => __('ui::ui.carousel'),
    ]) }}
>
    {{ $slot }}
</div>
