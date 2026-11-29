@blaze(fold: true)
@props([
    'inset' => false,
])
<div {{ $attributes->merge(['data-slot' => 'menu-label', 'data-inset' => $inset ? true : null]) }}>{{ $slot }}</div>
