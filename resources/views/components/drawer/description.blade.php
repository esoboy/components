@blaze(fold: true)
<p {{ $attributes->merge(['data-slot' => 'drawer-description', 'x-bind:id' => "\$id('ui-drawer-desc')"]) }}>{{ $slot }}</p>
