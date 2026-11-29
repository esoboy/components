@blaze(fold: true)
<div
    x-ref="trigger"
    role="button"
    tabindex="0"
    x-bind:aria-expanded="String(open)"
    x-on:click="toggle()"
    x-on:keydown.enter.prevent="if ($event.target === $el) toggle()"
    x-on:keydown.space.prevent="if ($event.target === $el) toggle()"
    x-on:pointerenter="if ($event.pointerType !== 'touch') scheduleOpen()"
    x-on:pointerleave="scheduleClose()"
    {{ $attributes->merge(['data-slot' => 'navigation-menu-trigger']) }}
>{{ $slot }}<x-ui::icon name="chevron-down" size="xs" /></div>
