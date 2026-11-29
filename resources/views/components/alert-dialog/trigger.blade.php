@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'alert-dialog-trigger', 'x-on:click' => 'show($el.firstElementChild ?? $el)']) }}>{{ $slot }}</div>
