<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Contracts\Pagination\CursorPaginator;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Contracts\Pagination\Paginator;

final readonly class PaginatorSummary
{
    public function __construct(
        public ?int $from,
        public ?int $to,
        public ?int $total,
        public ?int $count,
        public ?string $text,
    ) {}

    /**
     * Resolve pagination summary metrics & localized summary copy from a Laravel paginator or explicit totals.
     */
    public static function resolve(
        mixed $paginator = null,
        ?int $total = null,
        ?int $from = null,
        ?int $to = null,
        string $format = 'range',
    ): self {
        $resolvedFormat = UiAttributes::enum($format, ['range', 'total'], 'range');

        if ($paginator instanceof LengthAwarePaginator) {
            $resolvedTotal = $paginator->total();
            $first = $paginator->firstItem();
            $last = $paginator->lastItem();
            $hasRange = $resolvedFormat === 'range' && is_int($first) && is_int($last);

            return new self(
                from: is_int($first) ? $first : null,
                to: is_int($last) ? $last : null,
                total: $resolvedTotal,
                count: $resolvedTotal,
                text: $hasRange
                    ? __('ui::ui.pagination_showing', [
                        'from' => $first,
                        'to' => $last,
                        'total' => $resolvedTotal,
                    ])
                    : trans_choice('ui::ui.table_total', $resolvedTotal, ['count' => $resolvedTotal]),
            );
        }

        if ($paginator instanceof Paginator || $paginator instanceof CursorPaginator) {
            $items = $paginator->items();
            $count = count($items);

            return new self(
                from: null,
                to: null,
                total: null,
                count: $count,
                text: trans_choice('ui::ui.table_total', $count, ['count' => $count]),
            );
        }

        if ($total !== null) {
            $intTotal = max(0, $total);
            if ($resolvedFormat === 'range' && $from !== null && $to !== null && $intTotal > 0) {
                return new self(
                    from: $from,
                    to: $to,
                    total: $intTotal,
                    count: $intTotal,
                    text: __('ui::ui.pagination_showing', [
                        'from' => $from,
                        'to' => $to,
                        'total' => $intTotal,
                    ]),
                );
            }

            return new self(
                from: null,
                to: null,
                total: $intTotal,
                count: $intTotal,
                text: trans_choice('ui::ui.table_total', $intTotal, ['count' => $intTotal]),
            );
        }

        return new self(null, null, null, null, null);
    }
}
