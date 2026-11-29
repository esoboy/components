@blaze(fold: true)
<p {{ $attributes->merge(['data-slot' => 'dialog-description', 'x-bind:id' => "\$id('ui-dialog-desc')"]) }}>{{ $slot }}</p>
