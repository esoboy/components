@blaze
<x-ui::button
    variant="outline"
    size="icon-sm"
    x-on:click="next()"
    x-bind:disabled="!canNext"
    :aria-label="__('ui::ui.next_slide')"
    {{ $attributes->merge(['data-carousel-next' => '']) }}
>
    <?php if (! \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot)): ?>
        <x-ui::icon name="chevron-right" size="sm" />
    <?php else: ?>
        {{ $slot }}
    <?php endif; ?>
</x-ui::button>
