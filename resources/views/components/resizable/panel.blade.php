@blaze(fold: true)
@props([
    'defaultSize' => null,
    'minSize' => 10,
    'maxSize' => 90,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'resizable-panel',
        extra: [
            'data-default-size' => $defaultSize !== null ? (string) $defaultSize : null,
            'data-min-size' => (string) $minSize,
            'data-max-size' => (string) $maxSize,
        ],
    );
@endphp
<div {{ $attributes->merge($meta) }}>{{ $slot }}</div>
