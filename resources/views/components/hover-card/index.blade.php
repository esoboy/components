@blaze
@props([
    'openDelay' => 250,
    'closeDelay' => 150,
])
<div {{ $attributes->merge([
    'data-slot' => 'hover-card',
    'x-data' => 'uiPopover({ hoverDelay: '.(int) $openDelay.', closeDelay: '.(int) $closeDelay.' })',
    'x-on:keydown.escape.window' => 'if (open) hide()',
]) }}>{{ $slot }}</div>
