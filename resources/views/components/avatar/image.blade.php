@blaze(fold: true)
@props([
    'src' => null,
    'alt' => '',
])
<?php if (is_string($src) && trim($src) !== ''): ?>
<img
    x-data="uiAvatarImage()"
    x-on:load="onLoad()"
    x-on:error="onError()"
    {{ $attributes->merge(['data-slot' => 'avatar-image', 'src' => $src, 'alt' => $alt, 'loading' => 'lazy', 'decoding' => 'async']) }}
/>
<?php endif; ?>
