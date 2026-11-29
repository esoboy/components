@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'alert-dialog-action', 'x-on:click' => 'hide()']) }}>{{ $slot }}</div>
