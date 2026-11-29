@blaze
@props([
    'direction' => 'horizontal',
])
@php
    $dir = $direction === 'vertical' ? 'vertical' : 'horizontal';
    $config = \Illuminate\Support\Js::from(['direction' => $dir]);
@endphp
<div
    x-data="uiResizable({{ $config }})"
    {{ $attributes->merge(['data-slot' => 'resizable-group', 'data-direction' => $dir]) }}
>
    {{ $slot }}
</div>
