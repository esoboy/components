@php
    $treeDisabled = (bool) ($treeDisabled ?? false);
    $expandLabel = $expandLabel ?? __('ui::ui.expand');
    $expandLabelJs = $expandLabelJs ?? \Illuminate\Support\Js::from($expandLabel);
    $collapseLabelJs = $collapseLabelJs ?? \Illuminate\Support\Js::from(__('ui::ui.collapse'));
@endphp
@foreach ($nodes as $node)
    @php
        $nodeId = (string) $node['value'];
        $nodeIdJs = \Illuminate\Support\Js::from($nodeId);
        $hasChildren = ! empty($node['children']);
        $nodeDisabled = $treeDisabled || (bool) ($node['disabled'] ?? false);
    @endphp
    <li
        wire:key="tree-node-{{ $nodeId }}"
        role="treeitem"
        data-node-id="{{ $nodeId }}"
        x-bind:tabindex="itemTabIndex({{ $nodeIdJs }})"
        x-on:focus="onItemFocus({{ $nodeIdJs }})"
        x-bind:aria-selected="String(isSelected({{ $nodeIdJs }}))"
        @if ($hasChildren) x-bind:aria-expanded="String(isExpanded({{ $nodeIdJs }}))" @endif
        @if ($nodeDisabled) data-disabled aria-disabled="true" @endif
        x-show="matchesFilter({{ $nodeIdJs }})"
    >
        <div
            data-slot="tree-node-row"
            data-node-id="{{ $nodeId }}"
            x-bind:data-selected="isSelected({{ $nodeIdJs }}) ? '' : null"
            @if ($nodeDisabled) data-disabled @endif
            x-on:click="select({{ $nodeIdJs }})"
        >
            @if ($hasChildren)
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
            @else
                <span data-slot="tree-spacer" aria-hidden="true"></span>
            @endif

            @if ($checkable)
                <input
                    type="checkbox"
                    tabindex="-1"
                    data-slot="checkbox"
                    data-size="sm"
                    x-bind:checked="isSelected({{ $nodeIdJs }})"
                    @if ($hasChildren) x-effect="$el.indeterminate = isIndeterminate({{ $nodeIdJs }})" @endif
                    x-on:click.stop="select({{ $nodeIdJs }})"
                    x-on:change.stop
                    @if ($nodeDisabled) disabled @endif
                />
            @endif

            <span data-slot="tree-label">{{ $node['label'] }}</span>
        </div>

        @if ($hasChildren)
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
        @endif
    </li>
@endforeach
