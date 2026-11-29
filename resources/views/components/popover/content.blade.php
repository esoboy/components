@blaze
@props([
    'side' => 'bottom',
    'align' => 'center',
    'offset' => 8,
])
@php
    $side = in_array($side, ['top', 'right', 'bottom', 'left'], true) ? $side : 'bottom';
    $placement = match ($align) {
        'start' => $side.'-start',
        'end' => $side.'-end',
        default => $side,
    };
    $anchorAttr = 'x-anchor.'.$placement.'.offset.'.max(0, (int) $offset).'.fixed';
@endphp
<div
    x-ref="panel"
    popover="auto"
    x-on:toggle="onToggle($event)"
    {{ $attributes->merge(['data-slot' => 'popover-content', 'data-side' => $side, $anchorAttr => '$refs.trigger']) }}
>{{ $slot }}</div>
