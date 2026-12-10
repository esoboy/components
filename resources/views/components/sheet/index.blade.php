@blaze(fold: true)
@props([
    'open' => false,
    'dismissible' => true,
])
<div {{ $attributes->merge([
    'data-slot' => 'sheet',
    'x-data' => 'uiDialog({ open: '.($open ? 'true' : 'false').', dismissible: '.($dismissible ? 'true' : 'false').' })',
    'x-modelable' => 'open',
    'x-id' => "['ui-sheet-title', 'ui-sheet-desc']",
]) }}>{{ $slot }}</div>
