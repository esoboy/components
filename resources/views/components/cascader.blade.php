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
    $flat = \Esoboy\Ui\Support\DataMapper::flattenTreeByPath($mapped);
    $levels = \Esoboy\Ui\Support\DataMapper::treeLevels($mapped);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'cascader', size: $size);
    $isChangeOnSelect = \Esoboy\Ui\Support\UiAttributes::resolveBool($changeOnSelect);
    $isSearchable = \Esoboy\Ui\Support\UiAttributes::resolveBool($searchable);
    $isClearable = \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable);
    $placeholderText = $placeholder ?? __('ui::ui.select');
    $config = \Illuminate\Support\Js::from([
        'value' => is_array($value) ? array_values($value) : (($value !== null && $value !== '') ? [(string) $value] : []),
        'changeOnSelect' => $isChangeOnSelect,
        'searchable' => $isSearchable,
        'separator' => (string) $separator,
        'placeholder' => $placeholderText,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $optionsJson = json_encode($flat, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $columnsAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'data-slot' => 'cascader-columns',
        'x-show' => $isSearchable ? '!isSearching' : null,
    ]);
    $optionDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => true]);
@endphp
<div
    x-data="uiCascader({{ $config }})"
    x-modelable="value"
    {{ $split->rootBag($attributes) }}
>
    <script type="application/json" x-ref="optionsData">{!! $optionsJson !!}</script>
    @include('ui::partials.picker-trigger', [
        'trigger' => $trigger ?? null,
        'fieldId' => $split->id,
        'describedBy' => $split->describedBy,
        'ariaLabel' => $split->ariaLabel,
        'ariaLabelledBy' => $split->ariaLabelledBy,
        'isDisabled' => $split->disabled,
        'isRequired' => $split->required,
        'isInvalid' => $split->invalid,
        'haspopup' => 'listbox',
        'toggleExpr' => 'toggle()',
        'clearable' => $isClearable,
        'clearShowExpr' => 'hasSelection',
        'trailingIcon' => 'chevron-down',
        'trailingIconSize' => 'xs',
        'placeholderExpr' => '!hasSelection',
        'valueTextExpr' => 'displayLabel',
        'initialText' => $placeholderText,
    ])

    <div
        x-ref="panel"
        wire:ignore.self
        popover="auto"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="cascader-content"
    >
        <?php if ($isSearchable): ?>
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'role' => 'combobox',
                'keydown' => 'onSearchKeydown($event)',
            ])
        <?php endif; ?>
        <?php if ($levels === []): ?>
            <div data-slot="search-empty">{{ $emptyText ?? __('ui::ui.empty.options') }}</div>
        <?php else: ?>
            <?php if ($isSearchable): ?>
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
            <?php endif; ?>
            <div {{ $columnsAttrs }}>
                <?php foreach ($levels as $depth => $groups): ?>
                    <div wire:key="cascader-col-{{ $depth }}" data-slot="cascader-column" x-show="isColumnVisible({{ $depth }})">
                        <?php foreach ($groups as $parentKey => $items): ?>
                            @php
                                $parentKeyJs = \Illuminate\Support\Js::from((string) $parentKey);
                            @endphp
                            <div wire:key="cascader-grp-{{ $depth }}-{{ md5((string) $parentKey) }}" data-slot="cascader-menu" role="listbox" x-show="isGroupVisible({{ $depth }}, {{ $parentKeyJs }})">
                                <?php foreach ($items as $item): ?>
                                    @php
                                        $valJs = \Illuminate\Support\Js::from($item['value']);
                                    @endphp
                                    <button
                                        wire:key="cascader-opt-{{ $depth }}-{{ md5((string) $parentKey) }}-{{ $item['value'] }}"
                                        type="button"
                                        role="option"
                                        data-slot="cascader-option"
                                        data-value="{{ $item['value'] }}"
                                        x-bind:data-active="isOptionActive({{ $depth }}, {{ $valJs }}) ? '' : null"
                                        x-bind:data-selected="isOptionSelected({{ $depth }}, {{ $valJs }}) ? '' : null"
                                        x-bind:aria-selected="String(isOptionSelected({{ $depth }}, {{ $valJs }}))"
                                        {{ $item['disabled'] ? $optionDisabledAttrs : '' }}
                                        x-on:click="pick({{ $depth }}, {{ $valJs }}, {{ $item['hasChildren'] ? 'true' : 'false' }}, {{ $item['disabled'] ? 'true' : 'false' }})"
                                    >
                                        <span>{{ $item['label'] }}</span>
                                        <?php if ($item['hasChildren']): ?>
                                            <x-ui::icon name="chevron-right" size="xs" />
                                        <?php endif; ?>
                                    </button>
                                <?php endforeach; ?>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</div>
