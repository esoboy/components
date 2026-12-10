@blaze(fold: true)
@props([
    'open' => false,
    'dismissible' => true,
])
<div {{ $attributes->merge([
    'data-slot' => 'dialog',
    'x-data' => 'uiDialog({ open: '.($open ? 'true' : 'false').', dismissible: '.($dismissible ? 'true' : 'false').' })',
    'x-modelable' => 'open',
    'x-id' => "['ui-dialog-title', 'ui-dialog-desc']",
]) }}>{{ $slot }}</div>
