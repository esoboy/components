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
    <ul x-ref="tree" role="tree" @if (! empty($isMultiple)) aria-multiselectable="true" @endif x-on:pointermove="onListPointerMove($event)" data-slot="tree-list">
        @include('ui::partials.tree-node', ['nodes' => $mapped, 'checkable' => (bool) ($checkable ?? false), 'treeDisabled' => (bool) ($isDisabled ?? false)])
    </ul>
    @if (! empty($searchable))
        <div data-slot="search-empty" x-show="visibleNodeCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    @endif
@endif
