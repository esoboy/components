@php
    $expandLabel = __('ui::ui.expand');
    $expandLabelJs = \Illuminate\Support\Js::from($expandLabel);
    $collapseLabelJs = \Illuminate\Support\Js::from(__('ui::ui.collapse'));
@endphp
@if (! empty($searchable))
    @include('ui::partials.search-box', [
        'variant' => 'embedded',
        'size' => 'sm',
        'role' => 'combobox',
        'keydown' => 'onSearchKeydown($event)',
    ])
@endif

@if ($mapped === [])
    <div data-slot="search-empty">{{ $emptyText ?? __('ui::ui.empty.nodes') }}</div>
@else
    <ul
        x-ref="tree"
        role="tree"
        @if (! empty($treeId)) id="{{ $treeId }}" @endif
        @if (! empty($treeDescribedBy)) aria-describedby="{{ $treeDescribedBy }}" @endif
        @if (! empty($treeAriaLabel)) aria-label="{{ $treeAriaLabel }}" @endif
        @if (! empty($treeAriaLabelledBy)) aria-labelledby="{{ $treeAriaLabelledBy }}" @endif
        @if (! empty($treeInvalid)) aria-invalid="true" @endif
        @if (! empty($treeRequired)) aria-required="true" @endif
        @if (! empty($isMultiple)) aria-multiselectable="true" @endif
        x-on:pointermove="onListPointerMove($event)"
        data-slot="tree-list"
    >
        @include('ui::partials.tree-node', [
            'nodes' => $mapped,
            'checkable' => (bool) ($checkable ?? false),
            'treeDisabled' => (bool) ($isDisabled ?? false),
            'expandLabel' => $expandLabel,
            'expandLabelJs' => $expandLabelJs,
            'collapseLabelJs' => $collapseLabelJs,
        ])
    </ul>
    @if (! empty($searchable))
        <div data-slot="search-empty" x-show="visibleNodeCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    @endif
@endif
