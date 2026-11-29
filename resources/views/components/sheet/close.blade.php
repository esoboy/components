@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'sheet-close', 'x-on:click' => 'hide()']) }}>{{ $slot }}</div>
