@blaze(fold: true)
@props([
    'heading' => null,
])
<div role="group" {{ $attributes->merge(['data-slot' => 'command-group']) }}><?php if ($heading !== null): ?><div data-slot="command-group-heading">{{ $heading }}</div><?php endif; ?>{{ $slot }}</div>
