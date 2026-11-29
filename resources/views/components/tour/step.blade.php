@blaze(fold: true)
@props([
    'target' => '',
    'title' => '',
    'description' => '',
    'placement' => 'bottom',
])
<div
    data-slot="tour-step"
    data-target="{{ $target }}"
    data-title="{{ $title }}"
    data-description="{{ $description }}"
    data-placement="{{ $placement }}"
>{{ $slot }}</div>
