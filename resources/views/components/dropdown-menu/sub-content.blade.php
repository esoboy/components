@blaze(fold: true)
<div
    x-ref="panel"
    wire:ignore.self
    popover="auto"
    role="menu"
    tabindex="-1"
    data-side="right"
    data-align="start"
    data-offset="4"
    x-on:toggle="onToggle($event)"
    x-on:pointerenter="show()"
    x-on:pointerleave="scheduleClose()"
    x-on:keydown="onMenuKeydown($event)"
    x-on:keydown.arrow-left.prevent.stop="hide(true)"
    {{ $attributes->merge(['data-slot' => 'dropdown-menu-sub-content']) }}
>{{ $slot }}</div>
