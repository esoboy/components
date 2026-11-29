@blaze(fold: true)
<div x-ref="list" role="listbox" x-on:pointermove="onListPointerMove($event)" {{ $attributes->merge(['data-slot' => 'command-list']) }}>{{ $slot }}</div>
