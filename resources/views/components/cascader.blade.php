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
@aware([
    'id' => null,
    'name' => null,
    'errorKey' => null,
    'errorBag' => 'default',
    'invalid' => null,
    'disabled' => false,
    'required' => false,
])
@php
    $mapped = \Esoboy\Ui\Support\DataMapper::tree($options, $optionValue, $optionLabel, $optionChildren, $optionDisabled);
    $flat = \Esoboy\Ui\Support\DataMapper::flattenTree($mapped);
    $levels = \Esoboy\Ui\Support\DataMapper::treeLevels($mapped);
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'cascader', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $placeholderText = $placeholder ?? __('ui::ui.select');
    $config = \Illuminate\Support\Js::from([
        'nodes' => $flat,
        'value' => is_array($value) ? array_values($value) : ($value ? [(string) $value] : []),
        'changeOnSelect' => (bool) $changeOnSelect,
        'searchable' => (bool) $searchable,
        'separator' => (string) $separator,
        'placeholder' => $placeholderText,
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiCascader({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    @isset($trigger)
        <div
            x-ref="trigger"
            data-slot="picker-trigger"
            data-custom-trigger
            @if ($fieldId) id="{{ $fieldId }}" @endif
            @if ($isDisabled) data-disabled aria-disabled="true" @endif
            @if ($isRequired) aria-required="true" @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
            aria-haspopup="listbox"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) toggle()"
            x-on:keydown="onTriggerKeydown($event)"
        >{{ $trigger }}</div>
    @else
        <div
            x-ref="trigger"
            role="button"
            tabindex="{{ $isDisabled ? '-1' : '0' }}"
            @if ($fieldId) id="{{ $fieldId }}" @endif
            @if ($isDisabled) data-disabled aria-disabled="true" @endif
            @if ($isRequired) aria-required="true" @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
            aria-haspopup="listbox"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) toggle()"
            x-on:keydown="onTriggerKeydown($event)"
            data-slot="picker-trigger"
        >
            <span data-slot="picker-value" x-bind:data-placeholder="!hasSelection ? '' : null" x-text="displayLabel">{{ $placeholderText }}</span>
            @if ($clearable)
                <button type="button" data-slot="select-clear" x-show="hasSelection" x-cloak x-on:click.stop="clear()" aria-label="{{ __('ui::ui.clear') }}">
                    <x-ui::icon name="x" size="xs" />
                </button>
            @endif
            <x-ui::icon name="chevron-down" size="xs" />
        </div>
    @endisset

    <div
        x-ref="panel"
        popover="auto"
        x-anchor.bottom-start.offset.6.fixed="$refs.trigger"
        x-on:toggle="onToggle($event)"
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
                    <div data-slot="search-empty" x-show="searchResults.length === 0" x-cloak>{{ __('ui::ui.empty.matches') }}</div>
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
