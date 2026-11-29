@blaze
@props([
    'open' => false,
    'side' => 'bottom',
    'dismissible' => true,
])
@php
    $side = in_array($side, ['top', 'right', 'bottom', 'left'], true) ? $side : 'bottom';
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'drawer',
    'data-side' => $side,
    'x-data' => "uiDrawer({ open: ".($open ? 'true' : 'false').", side: '{$side}', dismissible: ".($dismissible ? 'true' : 'false').' })',
    'x-modelable' => 'open',
    'x-id' => "['ui-drawer-title', 'ui-drawer-desc']",
]) }}>{{ $slot }}</div>
