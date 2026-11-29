@blaze(fold: true)
<h2 {{ $attributes->merge(['data-slot' => 'drawer-title', 'x-bind:id' => "\$id('ui-drawer-title')"]) }}>{{ $slot }}</h2>
