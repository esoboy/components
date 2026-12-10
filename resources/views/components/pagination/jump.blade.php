@blaze
@props([
    'current' => 1,
    'last' => 1,
    'size' => 'md',
    'pageName' => 'page',
    'label' => null,
    'buttonLabel' => null,
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $currentPage = max(1, (int) $current);
    $maxPage = max(1, (int) $last);
    $resolvedLabel = $label ?? __('ui::ui.jump_to');
    $resolvedButtonLabel = $buttonLabel ?? __('ui::ui.jump');
    $config = \Illuminate\Support\Js::from([
        'pageName' => (string) $pageName,
        'last' => $maxPage,
    ]);
@endphp
<div {{ $attributes->merge(['data-slot' => 'pagination-jump', 'data-last' => (string) $maxPage]) }} x-data="uiPaginationJump({{ $config }})">
    <span data-slot="pagination-jump-label" aria-hidden="true">{{ $resolvedLabel }}</span>
    <x-ui::input-group :size="$resolvedSize">
        <x-ui::input-group.input
            x-model="page"
            x-on:keydown.enter.prevent="submit()"
            type="number"
            min="1"
            :max="$maxPage"
            step="1"
            :placeholder="(string) $currentPage"
            :aria-label="$resolvedLabel"
        />
        <x-ui::input-group.addon align="inline-end">
            <x-ui::input-group.button type="button" size="icon-xs" x-on:click="submit()" :aria-label="$resolvedButtonLabel" :title="$resolvedButtonLabel">
                <x-ui::icon name="corner-down-left" size="xs" />
            </x-ui::input-group.button>
        </x-ui::input-group.addon>
    </x-ui::input-group>
</div>
