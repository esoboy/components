@blaze
@props([
    'column' => null,
    'align' => null,
    'sortValue' => null,
])
@php
    $colKey = is_string($column) && $column !== '' ? $column : null;
    $resolvedAlign = is_string($align) && in_array($align, ['left', 'center', 'right'], true) ? $align : null;
    $meta = array_filter([
        'data-slot' => 'data-table-cell',
        'data-column-key' => $colKey,
        'data-align' => $resolvedAlign,
        'data-sort-value' => $sortValue !== null ? (string) $sortValue : null,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<td
    @if ($colKey !== null) x-bind:data-column-hidden="!isColumnVisible({{ \Illuminate\Support\Js::from($colKey) }}) ? '' : null" @endif
    {{ $attributes->merge($meta) }}
>{{ $slot }}</td>
