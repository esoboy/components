@blaze(fold: true)
@props([
    'orientation' => 'horizontal',
])
@php
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
@endphp
<div {{ $attributes->merge(['data-slot' => 'button-group', 'data-orientation' => $orientation, 'role' => 'group']) }}>{{ $slot }}</div>
