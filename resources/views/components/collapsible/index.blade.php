@blaze(fold: true)
@props([
    'open' => false,
    'disabled' => false,
])
<div {{ $attributes->merge([
    'data-slot' => 'collapsible',
    'data-disabled' => $disabled ? true : null,
    'x-data' => 'uiDisclosure({ open: '.($open ? 'true' : 'false').', disabled: '.($disabled ? 'true' : 'false').' })',
    'x-modelable' => 'open',
    'x-bind:data-open' => "open ? '' : null",
    'x-bind:data-closed' => "!open ? '' : null",
]) }}>{{ $slot }}</div>
