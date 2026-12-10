@blaze
@props([
    'size' => 'md',
    'status' => null,
    'label' => null,
    'decorative' => false,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'spinner',
        size: $size,
        status: $status,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::MEDIA,
    );
    $isDecorative = \Esoboy\Ui\Support\UiAttributes::resolveBool($decorative);
    $a11y = $isDecorative
        ? ['aria-hidden' => 'true']
        : ['role' => 'status', 'aria-label' => $label ?? __('ui::ui.loading')];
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
        ...$a11y,
    ]) }}
><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
