@blaze(fold: true)
<h2 {{ $attributes->merge(['data-slot' => 'dialog-title', 'x-bind:id' => "\$id('ui-dialog-title')"]) }}>{{ $slot }}</h2>
