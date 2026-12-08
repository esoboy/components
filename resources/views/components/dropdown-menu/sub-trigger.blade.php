@blaze(fold: true)
@props([
    'inset' => false,
    'disabled' => false,
])
<div
    x-ref="trigger"
    role="menuitem"
    tabindex="-1"
    aria-haspopup="menu"
    x-bind:aria-expanded="String(open)"
    x-on:click="if (!$el.hasAttribute('data-disabled')) openMenu('first')"
    x-on:pointerenter="if (!$el.hasAttribute('data-disabled') && $event.pointerType !== 'touch') show()"
    x-on:pointerleave="if ($event.pointerType !== 'touch') scheduleClose()"
    x-on:keydown.enter.prevent.stop="if (!$el.hasAttribute('data-disabled')) openMenu('first')"
    x-on:keydown.space.prevent.stop="if (!$el.hasAttribute('data-disabled')) openMenu('first')"
    x-on:keydown.arrow-right.prevent.stop="if (!$el.hasAttribute('data-disabled')) openMenu('first')"
    {{ $attributes->merge([
        'data-slot' => 'menu-sub-trigger',
        'data-inset' => $inset ? true : null,
        'data-disabled' => $disabled ? true : null,
        'aria-disabled' => $disabled ? 'true' : null,
    ]) }}
>{{ $slot }}<x-ui::icon name="chevron-right" size="xs" data-slot="menu-shortcut" /></div>
