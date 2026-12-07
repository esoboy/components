@blaze(fold: true)
@props([
    'index' => 0,
])
<div
    x-on:click="openAt({{ (int) $index }})"
    {{ $attributes->merge(['data-slot' => 'media-preview-trigger']) }}
>{{ $slot }}</div>
