@blaze(fold: true)
@props([
    'open' => false,
])
<div {{ $attributes->merge([
    'data-slot' => 'popover',
    'x-data' => 'uiPopover({ open: '.($open ? 'true' : 'false').' })',
    'x-modelable' => 'open',
]) }}>{{ $slot }}</div>
