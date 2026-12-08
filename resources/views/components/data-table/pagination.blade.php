@blaze
@props([
    'navigate' => false,
    'pageName' => null,
    'onEachSide' => null,
    'jumpable' => false,
])
@aware([
    'paginator' => null,
    'livewire' => true,
    'size' => 'md',
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $isPaginator = $paginator instanceof \Illuminate\Contracts\Pagination\Paginator
        || $paginator instanceof \Illuminate\Contracts\Pagination\CursorPaginator;
    $hasPages = $isPaginator && $paginator->hasPages();
@endphp
<?php if ($hasPages): ?>
    <div data-slot="data-table-pagination">
        <x-ui::pagination
            :paginator="$paginator"
            :livewire="(bool) $livewire"
            :navigate="(bool) $navigate"
            :page-name="$pageName"
            :on-each-side="$onEachSide"
            :jumpable="(bool) $jumpable"
            :size="$sizeValue"
            :summary="false"
            {{ $attributes }}
        />
    </div>
<?php endif; ?>
