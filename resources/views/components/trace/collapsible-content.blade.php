@blaze(fold: true)
<div x-show="open" x-collapse x-cloak {{ $attributes->merge(['data-slot' => 'trace-collapsible-content']) }}>
    <div data-slot="trace-collapsible-inner">{{ $slot }}</div>
</div>
