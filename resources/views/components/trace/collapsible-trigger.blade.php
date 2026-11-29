@blaze(fold: true)
<div
    role="button"
    tabindex="0"
    x-on:click="toggle()"
    x-on:keydown.enter.prevent="if ($event.target === $el) toggle()"
    x-on:keydown.space.prevent="if ($event.target === $el) toggle()"
    x-bind:aria-expanded="String(open)"
    {{ $attributes->merge(['data-slot' => 'trace-collapsible-trigger']) }}
>{{ $slot }}<span data-slot="trace-chevron" aria-hidden="true"><x-ui::icon name="chevron-right" size="md" /></span></div>
