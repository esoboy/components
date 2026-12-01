@blaze
@props([
    'columns' => [],
    'rows' => [],
    'rowKey' => 'id',
    'searchable' => false,
    'selectable' => false,
    'columnToggle' => false,
    'selected' => [],
    'sortBy' => null,
    'sortDirection' => 'asc',
    'remote' => false,
    'debounce' => 250,
    'paginate' => true,
    'livewire' => false,
    'striped' => false,
    'stickyHeader' => false,
    'loading' => false,
    'emptyText' => null,
    'size' => 'md',
])
@php
    $normalizedColumns = [];
    foreach ($columns as $col) {
        if (! is_array($col) || ! isset($col['key'])) {
            continue;
        }
        $align = is_string($col['align'] ?? null) ? $col['align'] : 'left';
        $normalizedColumns[] = [
            'key' => (string) $col['key'],
            'label' => (string) ($col['label'] ?? $col['key']),
            'sortable' => (bool) ($col['sortable'] ?? false),
            'align' => in_array($align, ['left', 'center', 'right'], true) ? $align : 'left',
            'hidden' => (bool) ($col['hidden'] ?? false),
            'hideable' => (bool) ($col['hideable'] ?? true),
            'width' => is_string($col['width'] ?? null) && $col['width'] !== '' ? $col['width'] : null,
            'format' => is_callable($col['format'] ?? null) ? $col['format'] : null,
        ];
    }

    $isLengthAware = $rows instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator;
    $isPaginator = $rows instanceof \Illuminate\Contracts\Pagination\Paginator
        || $rows instanceof \Illuminate\Contracts\Pagination\CursorPaginator;

    if ($rows instanceof \Illuminate\Contracts\Pagination\Paginator || $rows instanceof \Illuminate\Contracts\Pagination\CursorPaginator) {
        $rowList = $rows->items();
    } elseif (is_array($rows)) {
        $rowList = $rows;
    } elseif ($rows instanceof \Traversable) {
        $rowList = iterator_to_array($rows, false);
    } else {
        $rowList = [];
    }

    $serverTotal = $isLengthAware ? $rows->total() : null;
    $hasCustomRows = $slot->isNotEmpty();
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $toggleableColumns = array_values(array_filter($normalizedColumns, static fn (array $col): bool => $col['hideable']));
    $colSpan = max(1, count($normalizedColumns) + ($selectable ? 1 : 0));

    $config = \Illuminate\Support\Js::from([
        'columns' => array_map(static fn (array $col): array => [
            'key' => $col['key'],
            'hidden' => $col['hidden'],
            'hideable' => $col['hideable'],
        ], $normalizedColumns),
        'selected' => is_array($selected) ? array_values($selected) : [],
        'sortBy' => $sortBy ? (string) $sortBy : '',
        'sortDirection' => $sortDirection === 'desc' ? 'desc' : 'asc',
        'remote' => (bool) $remote,
        'debounce' => (int) $debounce,
        'rowCount' => count($rowList),
        'selectedTemplate' => __('ui::ui.selected_count', ['count' => ':count']),
        'totalTemplate' => __('ui::ui.table_total', ['count' => ':count']),
        'filteredTemplate' => __('ui::ui.table_filtered', ['visible' => ':visible', 'total' => ':total']),
    ]);

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table',
        size: $sizeValue,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTROL,
        extra: [
            'data-striped' => $striped ? true : null,
            'data-sticky-header' => $stickyHeader ? true : null,
            'data-loading' => $loading ? true : null,
            'aria-busy' => $loading ? 'true' : null,
        ],
    );

    $showPagination = $paginate && $isPaginator && $rows->hasPages();
@endphp
<div
    x-data="uiDataTable({{ $config }})"
    x-modelable="selected"
    {{ $attributes->merge($meta) }}
>
    @if ($searchable || ($columnToggle && $toggleableColumns !== []) || isset($toolbar) || isset($actions))
        <div data-slot="data-table-toolbar">
            <div data-slot="data-table-toolbar-start">
                @if ($searchable)
                    <div data-slot="data-table-search">
                        @include('ui::partials.search-box', [
                            'variant' => 'field',
                            'size' => 'sm',
                            'keydown' => 'onSearchKeydown($event)',
                        ])
                    </div>
                @endif
                @isset($toolbar)
                    {{ $toolbar }}
                @endisset
            </div>

            @if (($columnToggle && $toggleableColumns !== []) || isset($actions))
                <div data-slot="data-table-actions">
                    @isset($actions)
                        {{ $actions }}
                    @endisset
                    @if ($columnToggle && $toggleableColumns !== [])
                        <x-ui::popover>
                            <x-ui::popover.trigger>
                                <x-ui::button variant="outline" size="sm">
                                    <x-ui::icon name="sliders-horizontal" size="xs" />
                                    {{ __('ui::ui.table_columns') }}
                                </x-ui::button>
                            </x-ui::popover.trigger>
                            <x-ui::popover.content align="end">
                                <div data-slot="data-table-columns-menu">
                                    @foreach ($toggleableColumns as $col)
                                        @php
                                            $colKeyJs = \Illuminate\Support\Js::from($col['key']);
                                        @endphp
                                        <label data-slot="data-table-column-item">
                                            <input
                                                type="checkbox"
                                                data-slot="checkbox"
                                                data-size="sm"
                                                x-bind:checked="isColumnVisible({{ $colKeyJs }})"
                                                x-on:change.stop="toggleColumn({{ $colKeyJs }})"
                                            />
                                            <span>{{ $col['label'] }}</span>
                                        </label>
                                    @endforeach
                                    <x-ui::separator />
                                    <x-ui::button variant="ghost" size="xs" x-on:click="resetColumns()">
                                        {{ __('ui::ui.table_reset_layout') }}
                                    </x-ui::button>
                                </div>
                            </x-ui::popover.content>
                        </x-ui::popover>
                    @endif
                </div>
            @endif
        </div>
    @endif

    @if ($selectable)
        <div data-slot="data-table-selection" x-show="selected.length > 0" x-cloak role="status" aria-live="polite">
            <span data-slot="data-table-selection-count" x-text="selectedCountText"></span>
            <div data-slot="data-table-bulk-actions">
                @isset($bulkActions)
                    {{ $bulkActions }}
                @endisset
                <x-ui::button variant="ghost" size="xs" x-on:click="clearSelection()">
                    {{ __('ui::ui.table_clear_selection') }}
                </x-ui::button>
            </div>
        </div>
    @endif

    <div data-slot="data-table-container">
        @if ($loading)
            <div data-slot="data-table-loading" aria-hidden="true">
                <x-ui::spinner size="sm" />
            </div>
        @endif
        <table data-slot="table" data-size="{{ $sizeValue }}" @if ($striped) data-striped @endif>
            <thead data-slot="table-header">
                <tr data-slot="table-row">
                    @if ($selectable)
                        <th data-slot="table-head" data-column-select>
                            <input
                                type="checkbox"
                                data-slot="checkbox"
                                data-size="sm"
                                x-bind:checked="allVisibleSelected"
                                x-effect="$el.indeterminate = someVisibleSelected"
                                x-on:change.stop="toggleAllVisible()"
                                aria-label="{{ __('ui::ui.table_select_page') }}"
                            />
                        </th>
                    @endif
                    @foreach ($normalizedColumns as $col)
                        @php
                            $colKeyJs = \Illuminate\Support\Js::from($col['key']);
                            $initialAriaSort = ($sortBy !== null && (string) $sortBy === $col['key'])
                                ? ($sortDirection === 'desc' ? 'descending' : 'ascending')
                                : 'none';
                        @endphp
                        <th
                            data-slot="table-head"
                            data-column-key="{{ $col['key'] }}"
                            data-align="{{ $col['align'] }}"
                            aria-sort="{{ $initialAriaSort }}"
                            @if ($col['width'] !== null) style="width: {{ $col['width'] }}" @endif
                            x-bind:data-column-hidden="!isColumnVisible({{ $colKeyJs }}) ? '' : null"
                            x-bind:aria-sort="sortBy === {{ $colKeyJs }} ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'"
                        >
                            @if ($col['sortable'])
                                <button
                                    type="button"
                                    data-slot="data-table-sort"
                                    x-bind:data-sort-state="sortState({{ $colKeyJs }})"
                                    x-on:click="toggleSort({{ $colKeyJs }})"
                                >
                                    <span>{{ $col['label'] }}</span>
                                    <span data-slot="data-table-sort-icon" aria-hidden="true">
                                        <x-ui::icon name="arrow-up" size="xs" x-show="sortState({{ $colKeyJs }}) === 'asc'" x-cloak />
                                        <x-ui::icon name="arrow-down" size="xs" x-show="sortState({{ $colKeyJs }}) === 'desc'" x-cloak />
                                        <x-ui::icon name="arrow-up-down" size="xs" x-show="sortState({{ $colKeyJs }}) === 'none'" />
                                    </span>
                                </button>
                            @else
                                {{ $col['label'] }}
                            @endif
                        </th>
                    @endforeach
                </tr>
            </thead>
            <tbody x-ref="tbody" data-slot="table-body">
                @if ($hasCustomRows)
                    {{ $slot }}
                @else
                    @foreach ($rowList as $index => $row)
                        @php
                            $idVal = (string) (data_get($row, $rowKey) ?? $index);
                            $searchParts = [];
                            $renderedCells = [];
                            foreach ($normalizedColumns as $col) {
                                $cellRaw = data_get($row, $col['key']);
                                if ($col['format'] !== null) {
                                    $formatted = ($col['format'])($cellRaw, $row);
                                    $displayVal = is_scalar($formatted) || $formatted instanceof \Stringable ? (string) $formatted : '';
                                } else {
                                    $displayVal = is_scalar($cellRaw) ? (string) $cellRaw : '';
                                }
                                $sortVal = is_scalar($cellRaw) ? (string) $cellRaw : $displayVal;
                                if ($displayVal !== '') {
                                    $searchParts[] = $displayVal;
                                }
                                $renderedCells[] = [
                                    'key' => $col['key'],
                                    'align' => $col['align'],
                                    'display' => $displayVal,
                                    'sort' => $sortVal,
                                ];
                            }
                        @endphp
                        <x-ui::data-table.row :key="$idVal" :search-text="implode(' ', $searchParts)">
                            @foreach ($renderedCells as $cell)
                                <x-ui::data-table.cell :column="$cell['key']" :align="$cell['align']" :sort-value="$cell['sort']">
                                    {{ $cell['display'] }}
                                </x-ui::data-table.cell>
                            @endforeach
                        </x-ui::data-table.row>
                    @endforeach
                @endif
                <tr data-slot="data-table-empty-row" x-show="visibleRowCount === 0" x-cloak>
                    <td colspan="{{ $colSpan }}" data-slot="data-table-empty">
                        @isset($empty)
                            {{ $empty }}
                        @else
                            <span x-text="hasQuery ? {{ \Illuminate\Support\Js::from(__('ui::ui.empty.matches')) }} : {{ \Illuminate\Support\Js::from($emptyText ?? __('ui::ui.empty.table')) }}">{{ $emptyText ?? __('ui::ui.empty.table') }}</span>
                        @endisset
                    </td>
                </tr>
            </tbody>
        </table>
    </div>

    @if ($serverTotal !== null || $showPagination || isset($footer) || ! $isPaginator)
        <div data-slot="data-table-footer">
            <div data-slot="data-table-summary">
                @if ($serverTotal !== null)
                    <span>{{ trans_choice('ui::ui.table_total', $serverTotal, ['count' => $serverTotal]) }}</span>
                @elseif (! $isPaginator)
                    <span x-text="summaryText">{{ trans_choice('ui::ui.table_total', count($rowList), ['count' => count($rowList)]) }}</span>
                @endif
            </div>
            @if (isset($footer))
                <div data-slot="data-table-footer-end">{{ $footer }}</div>
            @elseif ($showPagination)
                <div data-slot="data-table-footer-end">
                    <x-ui::pagination :paginator="$rows" :livewire="(bool) $livewire" :size="$sizeValue" :summary="false" />
                </div>
            @endif
        </div>
    @endif
</div>
