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
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $summaryText = $hasSlot
        ? null
        : \Esoboy\Ui\Support\PaginatorSummary::resolve(
            paginator: $paginator,
            total: $total !== null ? (int) $total : null,
            from: $from !== null ? (int) $from : null,
            to: $to !== null ? (int) $to : null,
            format: (string) $format,
        )->text;
@endphp
<?php if ($hasSlot || $summaryText !== null): ?>
    <div {{ $attributes->merge(['data-slot' => 'data-table-count']) }}>{{ $hasSlot ? $slot : $summaryText }}</div>
<?php endif; ?>
