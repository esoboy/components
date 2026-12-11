@blaze(fold: true)
@props([
    'open' => false,
    'dismissible' => true,
])
<div {{ $attributes->merge([
    'data-slot' => 'drawer',
    'x-data' => 'uiDrawer({ open: '.($open ? 'true' : 'false').', dismissible: '.($dismissible ? 'true' : 'false').' })',
    'x-modelable' => 'open',
    'x-id' => "['ui-drawer-title', 'ui-drawer-desc']",
]) }}>{{ $slot }}</div>
