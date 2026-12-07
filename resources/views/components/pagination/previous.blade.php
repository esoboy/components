@blaze
@props([
    'href' => null,
    'disabled' => false,
    'navigate' => false,
])
<x-ui::pagination.link :href="$href" :disabled="$disabled" :navigate="$navigate" data-slot="pagination-previous" {{ $attributes->merge(['aria-label' => __('ui::ui.previous_page')]) }}><x-ui::icon name="chevron-left" size="sm" /><span>{{ \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot) ? $slot : __('ui::ui.previous_page') }}</span></x-ui::pagination.link>
