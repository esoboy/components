@blaze(fold: true)
@props([
    'open' => false,
])
<div {{ $attributes->merge([
    'data-slot' => 'dropdown-menu',
    'x-data' => 'uiMenu({ open: '.($open ? 'true' : 'false').' })',
    'x-modelable' => 'open',
]) }}>{{ $slot }}</div>
