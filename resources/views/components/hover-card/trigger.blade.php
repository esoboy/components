@blaze(fold: true)
<div
    x-ref="trigger"
    x-on:pointerenter="if ($event.pointerType !== 'touch') scheduleOpen()"
    x-on:pointerleave="scheduleClose()"
    x-on:focusin="show()"
    x-on:focusout="scheduleClose()"
    {{ $attributes->merge(['data-slot' => 'hover-card-trigger']) }}
>{{ $slot }}</div>
