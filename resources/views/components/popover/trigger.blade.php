@blaze(fold: true)
<div x-ref="trigger" data-aria-expanded-proxy x-on:click="toggle()" {{ $attributes->merge(['data-slot' => 'popover-trigger']) }}>{{ $slot }}</div>
