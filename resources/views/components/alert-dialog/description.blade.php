@blaze(fold: true)
<p {{ $attributes->merge(['data-slot' => 'alert-dialog-description', 'x-bind:id' => "\$id('ui-alert-desc')"]) }}>{{ $slot }}</p>
