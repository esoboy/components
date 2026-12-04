@blaze
@props([
    'current' => 1,
    'last' => 1,
    'size' => 'md',
    'livewire' => false,
    'pageName' => 'page',
    'action' => '',
    'query' => [],
    'label' => null,
    'buttonLabel' => null,
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $currentPage = max(1, (int) $current);
    $maxPage = max(1, (int) $last);
    $resolvedLabel = $label ?? __('ui::ui.jump_to');
    $resolvedButtonLabel = $buttonLabel ?? __('ui::ui.jump');
    $pageNameJs = \Illuminate\Support\Js::from((string) $pageName);
    $hiddenFields = [];
    if (! $livewire && is_array($query) && $query !== []) {
        foreach (array_filter(explode('&', \Illuminate\Support\Arr::query($query)), 'strlen') as $pair) {
            [$qKey, $qVal] = array_pad(explode('=', $pair, 2), 2, '');
            $hiddenFields[] = [urldecode($qKey), urldecode($qVal)];
        }
    }
    $formAttrs = $livewire
        ? [
            'data-slot' => 'pagination-jump',
            'x-data' => '',
            'x-on:submit.prevent' => "const input = \$refs.jumpInput; const n = Number(input?.value); const max = Math.max(1, Number(input?.max) || 1); if (Number.isInteger(n) && n >= 1 && n <= max) { \$wire.gotoPage(n, input?.name || {$pageNameJs}); input.value = '' }",
        ]
        : [
            'data-slot' => 'pagination-jump',
            'method' => 'get',
            'action' => $action,
        ];
@endphp
<form {{ $attributes->merge($formAttrs) }}>
    @foreach ($hiddenFields as [$qKey, $qVal])
        <input type="hidden" name="{{ $qKey }}" value="{{ $qVal }}" />
    @endforeach
    <span data-slot="pagination-jump-label" aria-hidden="true">{{ $resolvedLabel }}</span>
    <x-ui::input-group :size="$resolvedSize">
        <x-ui::input-group.input
            x-ref="jumpInput"
            type="number"
            :name="$pageName"
            min="1"
            :max="$maxPage"
            step="1"
            required
            :placeholder="(string) $currentPage"
            :aria-label="$resolvedLabel"
        />
        <x-ui::input-group.addon align="inline-end">
            <x-ui::input-group.button type="submit" size="icon-xs" :aria-label="$resolvedButtonLabel" :title="$resolvedButtonLabel">
                <x-ui::icon name="corner-down-left" size="xs" />
            </x-ui::input-group.button>
        </x-ui::input-group.addon>
    </x-ui::input-group>
</form>
