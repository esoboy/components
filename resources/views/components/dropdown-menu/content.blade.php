@blaze
@props([
    'side' => 'bottom',
    'align' => 'start',
    'offset' => 6,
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
    role="menu"
    tabindex="-1"
    x-on:toggle="onToggle($event)"
    x-on:keydown="onMenuKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'dropdown-menu-content', 'data-side' => $side, $anchorAttr => '$refs.trigger']) }}
>{{ $slot }}</div>
