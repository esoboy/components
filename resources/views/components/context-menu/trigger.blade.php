@blaze(fold: true)
<div x-ref="trigger" x-on:contextmenu.prevent="openAt($event)" {{ $attributes->merge(['data-slot' => 'context-menu-trigger']) }}>{{ $slot }}</div>
