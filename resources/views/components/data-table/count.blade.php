@blaze
@props([
    'format' => 'range',
    'total' => null,
    'from' => null,
    'to' => null,
])
@aware([
    'paginator' => null,
])
@php
    $resolvedFormat = in_array($format, ['range', 'total'], true) ? $format : 'range';
    $summaryText = null;

    if ($slot->isEmpty()) {
        if ($paginator instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator) {
            $serverTotal = $paginator->total();
            if ($resolvedFormat === 'range' && $paginator->firstItem() !== null && $paginator->lastItem() !== null) {
                $summaryText = __('ui::ui.pagination_showing', [
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                    'total' => $serverTotal,
                ]);
            } else {
                $summaryText = trans_choice('ui::ui.table_total', $serverTotal, ['count' => $serverTotal]);
            }
        } elseif ($total !== null) {
            $intTotal = max(0, (int) $total);
            if ($resolvedFormat === 'range' && $from !== null && $to !== null && $intTotal > 0) {
                $summaryText = __('ui::ui.pagination_showing', [
                    'from' => (int) $from,
                    'to' => (int) $to,
                    'total' => $intTotal,
                ]);
            } else {
                $summaryText = trans_choice('ui::ui.table_total', $intTotal, ['count' => $intTotal]);
            }
        } elseif ($paginator instanceof \Illuminate\Contracts\Pagination\Paginator || $paginator instanceof \Illuminate\Contracts\Pagination\CursorPaginator) {
            $itemCount = count($paginator->items());
            $summaryText = trans_choice('ui::ui.table_total', $itemCount, ['count' => $itemCount]);
        }
    }
@endphp
@if ($slot->isNotEmpty() || $summaryText !== null)
    <div {{ $attributes->merge(['data-slot' => 'data-table-count']) }}>
        @if ($slot->isNotEmpty())
            {{ $slot }}
        @else
            {{ $summaryText }}
        @endif
    </div>
@endif
