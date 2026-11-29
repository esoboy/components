@blaze(fold: true)
<div
    x-ref="trigger"
    x-on:click="open ? hide() : openMenu('first')"
    x-on:keydown="onTriggerKeydown($event)"
    x-bind:aria-expanded="String(open)"
    aria-haspopup="menu"
    {{ $attributes->merge(['data-slot' => 'dropdown-menu-trigger']) }}
>{{ $slot }}</div>
