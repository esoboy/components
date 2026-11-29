@blaze(fold: true)
@props([
    'inset' => false,
])
<div
    x-ref="trigger"
    role="menuitem"
    tabindex="-1"
    aria-haspopup="menu"
    x-bind:aria-expanded="String(open)"
    x-on:click="openMenu('first')"
    x-on:pointerenter="if ($event.pointerType !== 'touch') show()"
    x-on:pointerleave="if ($event.pointerType !== 'touch') scheduleClose()"
    x-on:keydown.enter.prevent="openMenu('first')"
    x-on:keydown.space.prevent="openMenu('first')"
    x-on:keydown.arrow-right.prevent="openMenu('first')"
    {{ $attributes->merge(['data-slot' => 'menu-sub-trigger', 'data-inset' => $inset ? true : null]) }}
>{{ $slot }}<x-ui::icon name="chevron-right" size="xs" data-slot="menu-shortcut" /></div>
