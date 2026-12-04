@blaze(fold: true)
<div x-ref="trigger" data-aria-expanded-proxy x-on:click="toggle()" {{ $attributes->merge(['data-slot' => 'collapsible-trigger']) }}>{{ $slot }}</div>
