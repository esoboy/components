@blaze(fold: true)
<h2 {{ $attributes->merge(['data-slot' => 'alert-dialog-title', 'x-bind:id' => "\$id('ui-alert-title')"]) }}>{{ $slot }}</h2>
