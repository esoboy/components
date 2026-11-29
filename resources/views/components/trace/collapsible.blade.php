@blaze
@props([
    'open' => false,
])
@php
    $config = \Illuminate\Support\Js::from(['open' => (bool) $open]);
@endphp
<div x-data="uiDisclosure({{ $config }})" {{ $attributes->merge(['data-slot' => 'trace-collapsible']) }}>{{ $slot }}</div>
