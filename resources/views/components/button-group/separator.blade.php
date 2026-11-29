@blaze(fold: true)
@props([
    'orientation' => 'vertical',
])
<x-ui::separator :orientation="$orientation" {{ $attributes->merge(['data-group-separator' => true]) }} />
