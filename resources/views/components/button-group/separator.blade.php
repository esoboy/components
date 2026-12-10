@blaze(fold: true, unsafe: ['slot'])
@props([
    'orientation' => 'vertical',
    'decorative' => true,
])
<x-ui::separator :orientation="$orientation" :decorative="$decorative" {{ $attributes->merge(['data-group-separator' => true]) }}>{{ $slot }}</x-ui::separator>
