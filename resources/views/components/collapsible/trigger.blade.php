@blaze(fold: true)
<div x-on:click="toggle()" x-bind:aria-expanded="String(open)" {{ $attributes->merge(['data-slot' => 'collapsible-trigger']) }}>{{ $slot }}</div>
