@blaze
@props([
    'side' => 'top',
    'align' => 'center',
    'offset' => 6,
])
@php
    $side = in_array($side, ['top', 'right', 'bottom', 'left'], true) ? $side : 'top';
    $placement = match ($align) {
        'start' => $side.'-start',
        'end' => $side.'-end',
        default => $side,
    };
    $anchorAttr = 'x-anchor.'.$placement.'.offset.'.max(0, (int) $offset).'.fixed';
@endphp
<div
    x-ref="panel"
    x-bind:id="$id('ui-tooltip')"
    popover="manual"
    role="tooltip"
    {{ $attributes->merge(['data-slot' => 'tooltip-content', 'data-side' => $side, $anchorAttr => '$refs.trigger']) }}
>{{ $slot }}</div>
