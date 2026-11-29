@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'dialog-close', 'x-on:click' => 'hide()']) }}>{{ $slot }}</div>
