@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'drawer-trigger', 'x-on:click' => 'show($el.firstElementChild ?? $el)']) }}>{{ $slot }}</div>
