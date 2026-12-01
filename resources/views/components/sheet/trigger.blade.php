@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'sheet-trigger', 'x-on:click' => 'show($el, $event)']) }}>{{ $slot }}</div>
