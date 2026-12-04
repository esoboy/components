@blaze(fold: true)
<div
    x-ref="trigger"
    data-aria-expanded-proxy
    data-aria-haspopup-proxy="menu"
    x-on:click="open ? hide() : openMenu('first')"
    x-on:keydown="onTriggerKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'dropdown-menu-trigger']) }}
>{{ $slot }}</div>
