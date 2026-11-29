@blaze
@props([
    'open' => false,
    'align' => 'default',
])
<div {{ $attributes->merge([
    'data-slot' => 'alert-dialog',
    'x-data' => 'uiDialog({ open: '.($open ? 'true' : 'false').', dismissible: false })',
    'x-modelable' => 'open',
    'x-id' => "['ui-alert-title', 'ui-alert-desc']",
]) }}>{{ $slot }}</div>
