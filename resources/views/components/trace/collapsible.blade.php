@blaze
@props([
    'open' => false,
    'disabled' => false,
])
<x-ui::collapsible :open="$open" :disabled="$disabled" {{ $attributes->merge(['data-slot' => 'trace-collapsible']) }}>{{ $slot }}</x-ui::collapsible>
