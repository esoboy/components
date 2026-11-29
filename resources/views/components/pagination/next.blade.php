@blaze
@props([
    'href' => null,
    'disabled' => false,
    'navigate' => false,
])
<x-ui::pagination.link :href="$href" :disabled="$disabled" :navigate="$navigate" data-slot="pagination-next" {{ $attributes->merge(['aria-label' => __('ui::ui.next_page')]) }}><span>{{ $slot->isNotEmpty() ? $slot : __('ui::ui.next_page') }}</span><x-ui::icon name="chevron-right" size="sm" /></x-ui::pagination.link>
