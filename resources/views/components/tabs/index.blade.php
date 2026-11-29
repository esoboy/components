@blaze
@props([
    'value' => null,
    'orientation' => 'horizontal',
])
@php
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'orientation' => $orientation,
    ]);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'tabs',
    'data-orientation' => $orientation,
    'x-data' => 'uiTabs('.$config.')',
    'x-modelable' => 'value',
]) }}>{{ $slot }}</div>
