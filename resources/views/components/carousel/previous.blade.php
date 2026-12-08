@blaze
<x-ui::button
    variant="outline"
    size="icon-sm"
    x-on:click="prev()"
    x-bind:disabled="!canPrev"
    :aria-label="__('ui::ui.previous_slide')"
    {{ $attributes->merge(['data-carousel-previous' => '']) }}
>
    <?php if (! \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot)): ?>
        <x-ui::icon name="chevron-left" size="sm" />
    <?php else: ?>
        {{ $slot }}
    <?php endif; ?>
</x-ui::button>
