@blaze
@props([
    'paginator' => null,
    'livewire' => true,
])
@aware([
    'size' => 'md',
])
<div {{ $attributes->merge(['data-slot' => 'data-table-footer']) }}>{{ $slot }}</div>
