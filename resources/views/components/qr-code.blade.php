@blaze(fold: true)
@props([
    'value' => '',
    'level' => 'M',
    'margin' => 2,
    'size' => 'md',
    'caption' => null,
    'label' => null,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'qr-code',
        size: $size,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::MEDIA,
    );
    $svg = \Esoboy\Ui\Support\QrCode::svgData((string) $value, (string) $level, (int) $margin);
@endphp
<figure {{ $attributes->merge($meta) }}>
    <svg
        data-slot="qr-code-svg"
        viewBox="0 0 {{ $svg['size'] }} {{ $svg['size'] }}"
        role="img"
        aria-label="{{ $label ?? (string) $value }}"
        xmlns="http://www.w3.org/2000/svg"
    >
        <path d="{{ $svg['path'] }}" fill="currentColor" />
    </svg>
    <?php if ($caption !== null): ?>
        <figcaption data-slot="qr-code-caption">{{ $caption }}</figcaption>
    <?php endif; ?>
</figure>
