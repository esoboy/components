@blaze(fold: true)
<div
    x-ref="panel"
    wire:ignore.self
    popover="auto"
    role="menu"
    tabindex="-1"
    data-side="bottom"
    data-align="start"
    data-offset="8"
    x-on:toggle="onToggle($event)"
    x-on:keydown="onMenuKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'menubar-content']) }}
>{{ $slot }}</div>
