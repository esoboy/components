@blaze(fold: true)
<div
    x-ref="trigger"
    x-bind:aria-describedby="$id('ui-tooltip')"
    x-on:pointerenter="if ($event.pointerType !== 'touch') scheduleOpen()"
    x-on:pointerleave="scheduleClose()"
    x-on:focusin="show()"
    x-on:focusout="hide()"
    {{ $attributes->merge(['data-slot' => 'tooltip-trigger']) }}
>{{ $slot }}</div>
