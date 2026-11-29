@blaze(fold: true)
<div x-show="open" x-collapse x-cloak {{ $attributes->merge(['data-slot' => 'collapsible-content']) }}>{{ $slot }}</div>
