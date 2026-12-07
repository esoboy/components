@blaze
<x-ui::button
    variant="outline"
    size="icon-sm"
    x-on:click="next()"
    x-bind:disabled="!canNext"
    :aria-label="__('ui::ui.next_slide')"
    {{ $attributes->merge(['data-carousel-next' => '']) }}
>
    @if (! \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot))
        <x-ui::icon name="chevron-right" size="sm" />
    @else
        {{ $slot }}
    @endif
</x-ui::button>
