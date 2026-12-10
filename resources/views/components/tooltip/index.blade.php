@blaze(fold: true)
@props([
    'delay' => 250,
    'closeDelay' => 80,
])
<div {{ $attributes->merge([
    'data-slot' => 'tooltip',
    'x-data' => 'uiPopover({ hoverDelay: '.(int) $delay.', closeDelay: '.(int) $closeDelay.' })',
    'x-id' => "['ui-tooltip']",
]) }}>{{ $slot }}</div>
