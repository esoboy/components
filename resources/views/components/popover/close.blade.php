@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'popover-close', 'x-on:click' => 'hide(true)']) }}>{{ $slot }}</div>
