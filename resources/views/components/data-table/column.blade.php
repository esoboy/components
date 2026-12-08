@blaze
@props([
    'name' => null,
    'label' => null,
    'sortable' => false,
    'sorted' => false,
    'direction' => 'asc',
    'align' => 'left',
    'hideable' => false,
    'hidden' => false,
    'pin' => null,
    'width' => null,
])
@php
    $colKey = is_string($name) && trim($name) !== '' ? trim($name) : null;
    $colLabel = is_string($label) && trim($label) !== '' ? trim($label) : null;
    $isSortable = \Esoboy\Ui\Support\UiAttributes::resolveBool($sortable);
    $isSorted = $isSortable && \Esoboy\Ui\Support\UiAttributes::resolveBool($sorted);
    $resolvedDirection = $direction === 'desc' ? 'desc' : 'asc';
    $sortState = $isSorted ? $resolvedDirection : 'none';
    $ariaSort = $isSorted
        ? ($resolvedDirection === 'desc' ? 'descending' : 'ascending')
        : ($isSortable ? 'none' : null);

    $resolvedAlign = in_array($align, ['left', 'center', 'right'], true) ? $align : 'left';
    $resolvedPin = in_array($pin, ['start', 'end'], true) ? $pin : null;
    $isHideable = $colKey !== null && \Esoboy\Ui\Support\UiAttributes::resolveBool($hideable);
    $isDefaultHidden = $colKey !== null && \Esoboy\Ui\Support\UiAttributes::resolveBool($hidden);
    $resolvedWidth = is_string($width) && trim($width) !== '' ? trim($width) : null;

    $actionAttrs = $isSortable
        ? $attributes->filter(static fn (mixed $v, string $k): bool => str_starts_with($k, 'wire:click') || str_starts_with($k, 'x-on:click') || str_starts_with($k, '@click'))
        : new \Illuminate\View\ComponentAttributeBag;
    $headerAttrs = $isSortable
        ? $attributes->except(array_keys($actionAttrs->getAttributes()))
        : $attributes;

    $existingStyle = $headerAttrs->get('style');
    $mergedStyle = null;
    if ($resolvedWidth !== null) {
        $mergedStyle = is_string($existingStyle) && trim($existingStyle) !== ''
            ? 'width: '.$resolvedWidth.'; '.trim($existingStyle)
            : 'width: '.$resolvedWidth;
    }

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'table-head',
        extra: [
            'data-column' => $colKey,
            'data-column-label' => $colLabel,
            'data-hideable' => $isHideable ? true : null,
            'data-default-hidden' => $isDefaultHidden ? true : null,
            'data-column-hidden' => $isDefaultHidden ? true : null,
            'data-align' => $resolvedAlign,
            'data-pin' => $resolvedPin,
            'aria-sort' => $ariaSort,
            'style' => $mergedStyle,
        ],
    );
@endphp
<th {{ $headerAttrs->except($mergedStyle !== null ? ['style'] : [])->merge($meta) }}>
    <?php if ($isSortable): ?>
        <button
            type="button"
            data-slot="data-table-sort"
            data-sort-state="{{ $sortState }}"
            {{ $actionAttrs }}
        >
            <span>{{ $slot }}</span>
            <span data-slot="data-table-sort-icon" aria-hidden="true">
                <?php if ($sortState === 'asc'): ?>
                    <x-ui::icon name="arrow-up" size="xs" />
                <?php elseif ($sortState === 'desc'): ?>
                    <x-ui::icon name="arrow-down" size="xs" />
                <?php else: ?>
                    <x-ui::icon name="arrow-up-down" size="xs" />
                <?php endif; ?>
            </span>
        </button>
    <?php else: ?>
        {{ $slot }}
    <?php endif; ?>
</th>
