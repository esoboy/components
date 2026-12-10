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
    ['wrapper' => $wrapperAttrs, 'control' => $paginationAttrs] = \Esoboy\Ui\Support\UiAttributes::splitWrapper($attributes);
@endphp
<?php if ($hasPages): ?>
    <div {{ $wrapperAttrs->merge(['data-slot' => 'data-table-pagination']) }}>
        <x-ui::pagination
            :paginator="$paginator"
            :livewire="\Esoboy\Ui\Support\UiAttributes::resolveBool($livewire)"
            :navigate="\Esoboy\Ui\Support\UiAttributes::resolveBool($navigate)"
            :page-name="$pageName"
            :on-each-side="$onEachSide"
            :jumpable="\Esoboy\Ui\Support\UiAttributes::resolveBool($jumpable)"
            :size="$sizeValue"
            :summary="false"
            {{ $paginationAttrs }}
        />
    </div>
<?php endif; ?>
