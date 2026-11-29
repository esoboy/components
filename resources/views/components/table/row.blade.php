@blaze(fold: true)
@props([
    'selected' => false,
])
<tr {{ $attributes->merge(['data-slot' => 'table-row', 'data-selected' => $selected ? true : null]) }}>{{ $slot }}</tr>
