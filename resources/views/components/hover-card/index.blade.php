@blaze(fold: true)
@props([
    'openDelay' => 250,
    'closeDelay' => 150,
])
<div {{ $attributes->merge([
    'data-slot' => 'hover-card',
    'x-data' => 'uiPopover({ hoverDelay: '.(int) $openDelay.', closeDelay: '.(int) $closeDelay.' })',
]) }}>{{ $slot }}</div>
