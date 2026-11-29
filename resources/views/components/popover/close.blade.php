@blaze(fold: true)
<span {{ $attributes->merge(['data-slot' => 'popover-close', 'x-on:click' => 'hide(true)']) }}>{{ $slot }}</span>
