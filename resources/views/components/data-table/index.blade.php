@blaze
@props([
    'selected' => [],
    'persist' => null,
    'minVisibleColumns' => 1,
    'striped' => false,
    'stickyHeader' => false,
    'loading' => false,
    'size' => 'md',
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $isStriped = \Esoboy\Ui\Support\UiAttributes::resolveBool($striped);
    $isStickyHeader = \Esoboy\Ui\Support\UiAttributes::resolveBool($stickyHeader);
    $isLoading = \Esoboy\Ui\Support\UiAttributes::resolveBool($loading);

    $config = \Illuminate\Support\Js::from([
        'selected' => is_array($selected) ? array_values($selected) : [],
        'persist' => is_string($persist) && trim($persist) !== '' ? trim($persist) : null,
        'minVisibleColumns' => max(0, (int) $minVisibleColumns),
        'selectedTemplate' => __('ui::ui.selected_count', ['count' => ':count']),
    ]);

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table',
        size: $sizeValue,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::CONTROL,
        extra: [
            'data-striped' => $isStriped ? true : null,
            'data-sticky-header' => $isStickyHeader ? true : null,
            'data-loading' => $isLoading ? true : null,
            'aria-busy' => $isLoading ? 'true' : null,
        ],
    );
@endphp
<div
    x-data="uiDataTable({{ $config }})"
    x-modelable="selected"
    x-on:keydown.escape.window="onWindowEscape($event)"
    {{ $attributes->merge($meta) }}
>{{ $slot }}</div>
