@php
    $treeDisabled = (bool) ($treeDisabled ?? false);
    $expandLabel = $expandLabel ?? __('ui::ui.expand');
    $expandLabelJs = $expandLabelJs ?? \Illuminate\Support\Js::from($expandLabel);
    $collapseLabelJs = $collapseLabelJs ?? \Illuminate\Support\Js::from(__('ui::ui.collapse'));
@endphp
<?php foreach ($nodes as $node): ?>
    @php
        $nodeId = (string) $node['value'];
        $nodeIdJs = \Illuminate\Support\Js::from($nodeId);
        $hasChildren = ! empty($node['children']);
        $nodeDisabled = $treeDisabled || (bool) ($node['disabled'] ?? false);
        $nodeItemAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
            'x-bind:aria-expanded' => $hasChildren ? "String(isExpanded({$nodeIdJs}))" : null,
            'data-disabled' => $nodeDisabled,
            'aria-disabled' => $nodeDisabled ? 'true' : null,
        ]);
        $nodeRowAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => $nodeDisabled]);
        $nodeCheckboxAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
            'x-effect' => $hasChildren ? "\$el.indeterminate = isIndeterminate({$nodeIdJs})" : null,
            'disabled' => $nodeDisabled,
        ]);
    @endphp
    <li
        wire:key="tree-node-{{ $nodeId }}"
        role="treeitem"
        data-node-id="{{ $nodeId }}"
        x-bind:tabindex="itemTabIndex({{ $nodeIdJs }})"
        x-on:focus="onItemFocus({{ $nodeIdJs }})"
        x-bind:aria-selected="String(isSelected({{ $nodeIdJs }}))"
        {{ $nodeItemAttrs }}
        x-show="matchesFilter({{ $nodeIdJs }})"
    >
        <div
            data-slot="tree-node-row"
            data-node-id="{{ $nodeId }}"
            x-bind:data-selected="isSelected({{ $nodeIdJs }}) ? '' : null"
            {{ $nodeRowAttrs }}
            x-on:click="select({{ $nodeIdJs }})"
        >
            <?php if ($hasChildren): ?>
                <button
                    type="button"
                    tabindex="-1"
                    data-slot="tree-toggle"
                    x-bind:data-expanded="isExpanded({{ $nodeIdJs }}) ? '' : null"
                    x-on:click.stop="toggleExpand({{ $nodeIdJs }})"
                    x-bind:aria-label="isExpanded({{ $nodeIdJs }}) ? {{ $collapseLabelJs }} : {{ $expandLabelJs }}"
                    aria-label="{{ $expandLabel }}"
                >
                    <x-ui::icon name="chevron-right" size="xs" />
                </button>
            <?php else: ?>
                <span data-slot="tree-spacer" aria-hidden="true"></span>
            <?php endif; ?>

            <?php if ($checkable): ?>
                <input
                    type="checkbox"
                    tabindex="-1"
                    data-slot="checkbox"
                    data-size="sm"
                    x-bind:checked="isSelected({{ $nodeIdJs }})"
                    x-on:click.stop="select({{ $nodeIdJs }})"
                    x-on:change.stop
                    {{ $nodeCheckboxAttrs }}
                />
            <?php endif; ?>

            <span data-slot="tree-label">{{ $node['label'] }}</span>
        </div>

        <?php if ($hasChildren): ?>
            <ul
                role="group"
                data-slot="tree-children"
                x-show="isExpanded({{ $nodeIdJs }})"
                x-collapse
            >
                @include('ui::partials.tree-node', [
                    'nodes' => $node['children'],
                    'checkable' => $checkable,
                    'treeDisabled' => $treeDisabled,
                    'expandLabel' => $expandLabel,
                    'expandLabelJs' => $expandLabelJs,
                    'collapseLabelJs' => $collapseLabelJs,
                ])
            </ul>
        <?php endif; ?>
    </li>
<?php endforeach; ?>
