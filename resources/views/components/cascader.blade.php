@blaze
@props([
    'options' => [],
    'optionValue' => 'value',
    'optionLabel' => 'label',
    'optionChildren' => 'children',
    'optionDisabled' => 'disabled',
    'value' => [],
    'changeOnSelect' => false,
    'searchable' => false,
    'separator' => ' / ',
    'clearable' => false,
    'placeholder' => null,
    'emptyText' => null,
    'size' => 'md',
])
@php
    $mapped = \Esoboy\Ui\Support\DataMapper::tree($options, $optionValue, $optionLabel, $optionChildren, $optionDisabled);
    $flat = \Esoboy\Ui\Support\DataMapper::flattenTree($mapped);
    $levels = \Esoboy\Ui\Support\DataMapper::treeLevels($mapped);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'cascader', size: $size);
    $placeholderText = $placeholder ?? __('ui::ui.select');
    $config = \Illuminate\Support\Js::from([
        'nodes' => $flat,
        'value' => is_array($value) ? array_values($value) : (($value !== null && $value !== '') ? [(string) $value] : []),
        'changeOnSelect' => (bool) $changeOnSelect,
        'searchable' => (bool) $searchable,
        'separator' => (string) $separator,
        'placeholder' => $placeholderText,
        'disabled' => $split['disabled'],
        'required' => $split['required'],
    ]);
@endphp
<div
    x-data="uiCascader({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    @include('ui::partials.picker-trigger', [
        'trigger' => $trigger ?? null,
        'fieldId' => $split['id'],
        'describedBy' => $split['describedBy'],
        'isDisabled' => $split['disabled'],
        'isRequired' => $split['required'],
        'isInvalid' => $split['invalid'],
        'haspopup' => 'listbox',
        'toggleExpr' => 'toggle()',
        'clearable' => (bool) $clearable,
        'clearShowExpr' => 'hasSelection',
        'trailingIcon' => 'chevron-down',
        'trailingIconSize' => 'xs',
        'placeholderExpr' => '!hasSelection',
        'valueTextExpr' => 'displayLabel',
        'initialText' => $placeholderText,
    ])

    <div
        x-ref="panel"
        popover="auto"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="cascader-content"
    >
        @if ($searchable)
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'role' => 'combobox',
                'keydown' => 'onSearchKeydown($event)',
            ])
        @endif
        @if ($levels === [])
            <div data-slot="search-empty">{{ $emptyText ?? __('ui::ui.empty.options') }}</div>
        @else
            @if ($searchable)
                <div
                    x-ref="results"
                    data-slot="cascader-results"
                    role="listbox"
                    x-show="isSearching"
                    x-cloak
                    x-on:pointermove="onResultsPointerMove($event)"
                >
                    <template x-for="item in searchResults" :key="item.key">
                        <button
                            type="button"
                            role="option"
                            data-slot="cascader-result"
                            x-bind:disabled="item.disabled"
                            x-bind:data-selected="isPathSelected(item.path) ? '' : null"
                            x-bind:aria-selected="String(isPathSelected(item.path))"
                            x-on:click="pickPath(item.path, item.disabled)"
                        >
                            <span x-text="item.label"></span>
                        </button>
                    </template>
                    <div data-slot="search-empty" x-show="searchResults.length === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
                </div>
            @endif
            <div data-slot="cascader-columns" @if ($searchable) x-show="!isSearching" @endif>
                @foreach ($levels as $depth => $groups)
                    <div data-slot="cascader-column" x-show="isColumnVisible({{ $depth }})">
                        @foreach ($groups as $parentKey => $items)
                            @php
                                $parentKeyJs = \Illuminate\Support\Js::from((string) $parentKey);
                            @endphp
                            <div data-slot="cascader-menu" role="listbox" x-show="isGroupVisible({{ $depth }}, {{ $parentKeyJs }})">
                                @foreach ($items as $item)
                                    @php
                                        $valJs = \Illuminate\Support\Js::from($item['value']);
                                    @endphp
                                    <button
                                        type="button"
                                        role="option"
                                        data-slot="cascader-option"
                                        data-value="{{ $item['value'] }}"
                                        x-bind:data-active="isOptionActive({{ $depth }}, {{ $valJs }}) ? '' : null"
                                        x-bind:data-selected="isOptionSelected({{ $depth }}, {{ $valJs }}) ? '' : null"
                                        x-bind:aria-selected="String(isOptionSelected({{ $depth }}, {{ $valJs }}))"
                                        @if ($item['disabled']) disabled @endif
                                        x-on:click="pick({{ $depth }}, {{ $valJs }}, {{ $item['hasChildren'] ? 'true' : 'false' }}, {{ $item['disabled'] ? 'true' : 'false' }})"
                                    >
                                        <span>{{ $item['label'] }}</span>
                                        @if ($item['hasChildren'])
                                            <x-ui::icon name="chevron-right" size="xs" />
                                        @endif
                                    </button>
                                @endforeach
                            </div>
                        @endforeach
                    </div>
                @endforeach
            </div>
        @endif
    </div>
</div>
