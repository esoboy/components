@blaze
<div
    x-ref="panel"
    popover="auto"
    role="menu"
    tabindex="-1"
    x-anchor.bottom-start.offset.8.fixed="$refs.trigger"
    x-on:toggle="onToggle($event)"
    x-on:keydown="onMenuKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'menubar-content']) }}
>{{ $slot }}</div>
