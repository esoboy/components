@blaze(fold: true)
@props([
    'src' => '',
    'alt' => '',
    'type' => null,
])
@php
    $srcStr = (string) $src;
    $resolvedType = 'image';

    if (is_string($type) && $type !== '') {
        $normalized = strtolower(trim($type));
        if ($normalized === 'video' || str_starts_with($normalized, 'video/')) {
            $resolvedType = 'video';
        } elseif ($normalized === 'audio' || str_starts_with($normalized, 'audio/')) {
            $resolvedType = 'audio';
        }
    } elseif (preg_match('/^data:(video|audio|image)\//i', trim($srcStr), $matches) === 1) {
        $resolvedType = strtolower($matches[1]);
    } else {
        $path = parse_url($srcStr, PHP_URL_PATH);
        $ext = is_string($path) ? strtolower(pathinfo($path, PATHINFO_EXTENSION)) : '';
        $resolvedType = match (true) {
            in_array($ext, ['mp4', 'webm', 'mov', 'ogv', 'm4v'], true) => 'video',
            in_array($ext, ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'], true) => 'audio',
            default => 'image',
        };
    }
@endphp
<?php if ($resolvedType === 'video'): ?>
    <video
        src="{{ $srcStr }}"
        preload="none"
        controls
        {{ $attributes->merge(['data-slot' => 'media-preview-media', 'data-media-type' => 'video']) }}
    ></video>
<?php elseif ($resolvedType === 'audio'): ?>
    <audio
        src="{{ $srcStr }}"
        preload="none"
        controls
        {{ $attributes->merge(['data-slot' => 'media-preview-media', 'data-media-type' => 'audio']) }}
    ></audio>
<?php else: ?>
    <img
        src="{{ $srcStr }}"
        alt="{{ (string) $alt }}"
        loading="lazy"
        decoding="async"
        {{ $attributes->merge(['data-slot' => 'media-preview-media', 'data-media-type' => 'image']) }}
    />
<?php endif; ?>
