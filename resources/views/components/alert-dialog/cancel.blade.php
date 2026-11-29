@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'alert-dialog-cancel', 'x-on:click' => 'hide()']) }}>{{ $slot }}</div>
