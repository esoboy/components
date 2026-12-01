@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'dialog-trigger', 'x-on:click' => 'show($el, $event)']) }}>{{ $slot }}</div>
