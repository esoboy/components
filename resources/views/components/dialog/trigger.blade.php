@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'dialog-trigger', 'x-on:click' => 'show($el.firstElementChild ?? $el)']) }}>{{ $slot }}</div>
