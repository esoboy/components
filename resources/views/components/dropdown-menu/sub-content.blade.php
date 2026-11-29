@blaze
<div
    x-ref="panel"
    popover="auto"
    role="menu"
    tabindex="-1"
    x-anchor.right-start.offset.4.fixed="$refs.trigger"
    x-on:toggle="onToggle($event)"
    x-on:pointerenter="show()"
    x-on:pointerleave="scheduleClose()"
    x-on:keydown="onMenuKeydown($event)"
    x-on:keydown.arrow-left.prevent.stop="hide(true)"
    {{ $attributes->merge(['data-slot' => 'dropdown-menu-sub-content']) }}
>{{ $slot }}</div>
