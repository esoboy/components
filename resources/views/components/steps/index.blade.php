@blaze
@props([
    'orientation' => 'horizontal',
    'size' => 'md',
    'current' => 1,
])
@php
    $dir = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
@endphp
<ol {{ $attributes->merge(['data-slot' => 'steps', 'data-orientation' => $dir, 'data-size' => $sizeValue]) }}>
    {{ $slot }}
</ol>
