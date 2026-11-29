@foreach ($nodes as $node)
    @php
        $nodeId = (string) $node['value'];
        $nodeIdJs = \Illuminate\Support\Js::from($nodeId);
        $hasChildren = ! empty($node['children']);
        $nodeDisabled = (bool) ($node['disabled'] ?? false);
    @endphp
    <li role="none" x-show="matchesFilter({{ $nodeIdJs }})">
        <div
            role="treeitem"
            tabindex="0"
            data-slot="tree-node-row"
            data-node-id="{{ $nodeId }}"
            x-bind:aria-selected="String(isSelected({{ $nodeIdJs }}))"
            @if ($hasChildren) x-bind:aria-expanded="String(isExpanded({{ $nodeIdJs }}))" @endif
            x-bind:data-selected="isSelected({{ $nodeIdJs }}) ? '' : null"
            @if ($nodeDisabled) data-disabled aria-disabled="true" @endif
            x-on:click="select({{ $nodeIdJs }})"
        >
            @if ($hasChildren)
                <button
                    type="button"
                    tabindex="-1"
                    data-slot="tree-toggle"
                    x-bind:data-expanded="isExpanded({{ $nodeIdJs }}) ? '' : null"
                    x-on:click.stop="toggleExpand({{ $nodeIdJs }})"
                    aria-label="{{ __('ui::ui.expand') }}"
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
                    x-effect="$el.indeterminate = isIndeterminate({{ $nodeIdJs }})"
                    x-on:click.stop="select({{ $nodeIdJs }})"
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
                @include('ui::partials.tree-node', ['nodes' => $node['children'], 'checkable' => $checkable])
            </ul>
        @endif
    </li>
@endforeach
