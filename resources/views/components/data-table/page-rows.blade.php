@blaze
@props([
    'options' => [15, 25, 50, 100],
    'value' => null,
    'label' => null,
    'unit' => null,
])
@aware([
    'paginator' => null,
    'size' => 'md',
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $selectSize = match ($sizeValue) {
        'lg' => 'md',
        'md' => 'sm',
        default => 'xs',
    };

    $normalizedOptions = [];
    foreach ($options as $opt) {
        if (is_scalar($opt) && (string) $opt !== '') {
            $normalizedOptions[] = (string) $opt;
        }
    }
    if ($normalizedOptions === []) {
        $normalizedOptions = ['15', '25', '50', '100'];
    }

    $resolvedValue = null;
    if ($value !== null && is_scalar($value)) {
        $resolvedValue = (string) $value;
    } elseif ($paginator instanceof \Illuminate\Contracts\Pagination\Paginator || $paginator instanceof \Illuminate\Contracts\Pagination\CursorPaginator) {
        $resolvedValue = (string) $paginator->perPage();
    }

    $prefixLabel = $label ?? __('ui::ui.table_per_page');
    $suffixUnit = $unit ?? __('ui::ui.table_per_page_unit');
    ['wrapper' => $wrapperAttrs, 'control' => $selectAttrs] = \Esoboy\Ui\Support\UiAttributes::splitWrapper($attributes);
@endphp
<div {{ $wrapperAttrs->merge(['data-slot' => 'data-table-page-rows']) }}>
    <?php if ($prefixLabel !== ''): ?>
        <span data-slot="data-table-page-rows-label">{{ $prefixLabel }}</span>
    <?php endif; ?>
    <x-ui::select
        :size="$selectSize"
        :value="$resolvedValue"
        :display-value="$resolvedValue"
        {{ $selectAttrs->merge(['aria-label' => __('ui::ui.table_per_page_aria')]) }}
    >
        <?php foreach ($normalizedOptions as $opt): ?>
            <x-ui::select.option :value="$opt">{{ $opt }}</x-ui::select.option>
        <?php endforeach; ?>
    </x-ui::select>
    <?php if ($suffixUnit !== ''): ?>
        <span data-slot="data-table-page-rows-unit">{{ $suffixUnit }}</span>
    <?php endif; ?>
</div>
