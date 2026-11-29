@blaze(fold: true)
@props([
    'as' => 'p',
    'size' => 'md',
    'status' => null,
    'muted' => false,
    'href' => null,
])
@php
    $tag = $href !== null ? 'a' : (in_array($as, ['p', 'span', 'div', 'small', 'strong', 'em'], true) ? $as : 'p');
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'text',
        size: $size,
        status: $status,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::TYPOGRAPHY,
        extra: [
            'data-muted' => $muted ? true : null,
            'href' => $href,
        ],
    );
@endphp
<{{ $tag }} {{ $attributes->merge($meta) }}>{{ $slot }}</{{ $tag }}>
