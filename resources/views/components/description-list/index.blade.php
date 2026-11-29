@blaze(fold: true)
@props([
    'columns' => 1,
    'size' => 'md',
    'bordered' => false,
])
@php
    $columns = max(1, min(4, (int) $columns));
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg']);
@endphp
<dl {{ $attributes->merge([
    'data-slot' => 'description-list',
    'data-size' => $resolvedSize,
    'data-columns' => (string) $columns,
    'data-bordered' => $bordered ? true : null,
]) }}>{{ $slot }}</dl>
