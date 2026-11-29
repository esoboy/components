@blaze
@props([
    'size' => 'md',
    'status' => null,
    'label' => null,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'spinner',
        size: $size,
        status: $status,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::MEDIA,
    );
@endphp
<svg
    {{ $attributes->merge([
        ...$meta,
        'xmlns' => 'http://www.w3.org/2000/svg',
        'viewBox' => '0 0 24 24',
        'fill' => 'none',
        'stroke' => 'currentColor',
        'stroke-width' => '2',
        'stroke-linecap' => 'round',
        'stroke-linejoin' => 'round',
        'role' => 'status',
        'aria-label' => $label ?? __('ui::ui.loading'),
    ]) }}
>{!! \Esoboy\Ui\Support\Icons::svg('loader-circle') ?? '' !!}</svg>
