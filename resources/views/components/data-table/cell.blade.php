@blaze(fold: true)
@props([
    'column' => null,
    'align' => null,
    'sortValue' => null,
])
@php
    $colKey = is_string($column) && $column !== '' ? $column : null;
    $resolvedAlign = is_string($align) && in_array($align, ['left', 'center', 'right'], true) ? $align : null;
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-cell',
        extra: [
            'data-column-key' => $colKey,
            'data-align' => $resolvedAlign,
            'data-sort-value' => $sortValue !== null ? (string) $sortValue : null,
        ],
    );
@endphp
<td
    @if ($colKey !== null) x-bind:data-column-hidden="!isColumnVisible({{ \Illuminate\Support\Js::from($colKey) }}) ? '' : null" @endif
    {{ $attributes->merge($meta) }}
>{{ $slot }}</td>
