@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'drawer-close', 'x-on:click' => 'hide()']) }}>{{ $slot }}</div>
