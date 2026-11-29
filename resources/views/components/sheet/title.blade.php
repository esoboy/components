@blaze(fold: true)
<h2 {{ $attributes->merge(['data-slot' => 'sheet-title', 'x-bind:id' => "\$id('ui-sheet-title')"]) }}>{{ $slot }}</h2>
