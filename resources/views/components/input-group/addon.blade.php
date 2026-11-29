@blaze(fold: true)
@props([
    'align' => 'inline-start',
])
@php
    $align = in_array($align, ['inline-start', 'inline-end', 'block-start', 'block-end'], true) ? $align : 'inline-start';
@endphp
<div {{ $attributes->merge(['data-slot' => 'input-group-addon', 'data-align' => $align]) }}>{{ $slot }}</div>
