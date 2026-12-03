@blaze
<div
    x-ref="panel"
    popover="auto"
    data-side="bottom"
    data-align="start"
    data-offset="8"
    x-on:toggle="onToggle($event)"
    x-on:pointerenter="show()"
    x-on:pointerleave="scheduleClose()"
    {{ $attributes->merge(['data-slot' => 'navigation-menu-content']) }}
>{{ $slot }}</div>
