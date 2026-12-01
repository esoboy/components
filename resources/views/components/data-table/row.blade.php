@blaze
@props([
    'key',
    'searchText' => null,
    'disabled' => false,
])
@aware([
    'selectable' => false,
])
@php
    $rowKey = (string) $key;
    $rowKeyJs = \Illuminate\Support\Js::from($rowKey);
    $isDisabled = (bool) $disabled;
    $meta = array_filter([
        'data-slot' => 'data-table-row',
        'data-row-key' => $rowKey,
        'data-search-text' => is_string($searchText) && $searchText !== '' ? $searchText : null,
        'data-disabled' => $isDisabled ? true : null,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<tr
    x-bind:data-selected="isRowSelected({{ $rowKeyJs }}) ? '' : null"
    {{ $attributes->merge($meta) }}
>
    @if ($selectable)
        <td data-slot="table-cell" data-column-select>
            <input
                type="checkbox"
                data-slot="checkbox"
                data-size="sm"
                @if ($isDisabled) disabled @endif
                x-bind:checked="isRowSelected({{ $rowKeyJs }})"
                x-on:change.stop="toggleRow({{ $rowKeyJs }})"
                aria-label="{{ __('ui::ui.table_select_row', ['id' => $rowKey]) }}"
            />
        </td>
    @endif
    {{ $slot }}
</tr>
