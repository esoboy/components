@blaze(fold: true)
<div x-ref="trigger" x-on:click="toggle()" x-bind:aria-expanded="String(open)" {{ $attributes->merge(['data-slot' => 'popover-trigger']) }}>{{ $slot }}</div>
