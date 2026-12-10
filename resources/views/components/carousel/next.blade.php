@blaze
<x-ui::button
    variant="outline"
    size="icon-sm"
    x-on:click="next()"
    x-bind:disabled="!canNext"
    {{ $attributes->merge(['data-carousel-next' => '', 'aria-label' => __('ui::ui.next_slide')]) }}
>
    <?php if (! \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot)): ?>
        <x-ui::icon name="chevron-right" size="sm" />
    <?php else: ?>
        {{ $slot }}
    <?php endif; ?>
</x-ui::button>
