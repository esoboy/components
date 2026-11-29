@blaze(fold: true)
@props([
    'heading' => null,
])
<div role="group" {{ $attributes->merge(['data-slot' => 'command-group']) }}>@if ($heading !== null)<div data-slot="command-group-heading">{{ $heading }}</div>@endif{{ $slot }}</div>
