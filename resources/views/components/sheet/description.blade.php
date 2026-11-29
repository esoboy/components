@blaze(fold: true)
<p {{ $attributes->merge(['data-slot' => 'sheet-description', 'x-bind:id' => "\$id('ui-sheet-desc')"]) }}>{{ $slot }}</p>
