@blaze(fold: true)
<div
    x-ref="trigger"
    x-bind:data-aria-describedby-proxy="$id('ui-tooltip')"
    x-on:pointerenter="if ($event.pointerType !== 'touch') scheduleOpen()"
    x-on:pointerleave="scheduleClose()"
    x-on:focusin="show()"
    x-on:focusout="hide()"
    {{ $attributes->merge(['data-slot' => 'tooltip-trigger']) }}
>{{ $slot }}</div>
