@blaze
@props([
    'href' => null,
    'disabled' => false,
    'navigate' => false,
])
<x-ui::pagination.link :href="$href" :disabled="$disabled" :navigate="$navigate" data-slot="pagination-next" {{ $attributes->merge(['aria-label' => __('ui::ui.next_page')]) }}><span>{{ \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot) ? $slot : __('ui::ui.next_page') }}</span><x-ui::icon name="chevron-right" size="sm" /></x-ui::pagination.link>
