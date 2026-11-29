@blaze(fold: true)
<div
    x-ref="trigger"
    role="menuitem"
    tabindex="0"
    aria-haspopup="menu"
    x-bind:aria-expanded="String(open)"
    x-bind:data-open="open ? '' : null"
    x-on:click="open ? hide() : openMenu('first')"
    x-on:pointerenter="if ($event.pointerType !== 'touch' && !open && $el.closest('[data-slot=menubar]')?.querySelector('[data-slot=menubar-content]:popover-open')) openMenu('first')"
    x-on:keydown="onTriggerKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'menubar-trigger']) }}
>{{ $slot }}</div>
