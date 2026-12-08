@php
    $expandLabel = __('ui::ui.expand');
    $expandLabelJs = \Illuminate\Support\Js::from($expandLabel);
    $collapseLabelJs = \Illuminate\Support\Js::from(__('ui::ui.collapse'));
    $treeListAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => ! empty($treeId) ? (string) $treeId : null,
        'aria-describedby' => ! empty($treeDescribedBy) ? (string) $treeDescribedBy : null,
        'aria-label' => ! empty($treeAriaLabel) ? (string) $treeAriaLabel : null,
        'aria-labelledby' => ! empty($treeAriaLabelledBy) ? (string) $treeAriaLabelledBy : null,
        'aria-invalid' => ! empty($treeInvalid) ? 'true' : null,
        'aria-required' => ! empty($treeRequired) ? 'true' : null,
        'aria-multiselectable' => ! empty($isMultiple) ? 'true' : null,
    ]);
@endphp
<?php if (! empty($searchable)): ?>
    @include('ui::partials.search-box', [
        'variant' => 'embedded',
        'size' => 'sm',
        'role' => 'combobox',
        'keydown' => 'onSearchKeydown($event)',
    ])
<?php endif; ?>

<?php if ($mapped === []): ?>
    <div data-slot="search-empty">{{ $emptyText ?? __('ui::ui.empty.nodes') }}</div>
<?php else: ?>
    <ul
        x-ref="tree"
        role="tree"
        {{ $treeListAttrs }}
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
    <?php if (! empty($searchable)): ?>
        <div data-slot="search-empty" x-show="visibleNodeCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    <?php endif; ?>
<?php endif; ?>
