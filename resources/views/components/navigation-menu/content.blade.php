@blaze
<div
    x-ref="panel"
    popover="auto"
    x-anchor.bottom-start.offset.8.fixed="$refs.trigger"
    x-on:toggle="onToggle($event)"
    x-on:pointerenter="show()"
    x-on:pointerleave="scheduleClose()"
    {{ $attributes->merge(['data-slot' => 'navigation-menu-content']) }}
>{{ $slot }}</div>
