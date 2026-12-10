@blaze(fold: true)
@props([
    'value' => null,
    'size' => 'md',
    'orientation' => 'horizontal',
])
@php
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'orientation' => $orientation,
    ]);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'tabs',
    'data-size' => $sizeValue,
    'data-orientation' => $orientation,
    'x-data' => 'uiTabs('.$config.')',
    'x-modelable' => 'value',
    'x-id' => "['ui-tabs']",
]) }}>{{ $slot }}</div>
