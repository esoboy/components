@blaze(fold: true)
<div
    x-ref="panel"
    wire:ignore.self
    popover="auto"
    role="menu"
    tabindex="-1"
    x-on:toggle="onToggle($event)"
    x-on:keydown="onMenuKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'context-menu-content']) }}
>{{ $slot }}</div>
