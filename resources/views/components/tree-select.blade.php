@blaze
@props([
    'options' => [],
    'optionValue' => 'value',
    'optionLabel' => 'label',
    'optionChildren' => 'children',
    'optionDisabled' => 'disabled',
    'value' => null,
    'multiple' => false,
    'checkable' => false,
    'cascade' => true,
    'searchable' => false,
    'clearable' => false,
    'defaultExpandAll' => false,
    'expanded' => [],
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'tree-select', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $isMultiple = (bool) $multiple || (bool) $checkable;
    $placeholderText = $placeholder ?? __('ui::ui.select');
    $config = \Illuminate\Support\Js::from([
        'nodes' => $flat,
        'value' => $value ?? ($isMultiple ? [] : ''),
        'multiple' => (bool) $multiple,
        'checkable' => (bool) $checkable,
        'cascade' => (bool) $cascade,
        'popover' => true,
        'defaultExpandAll' => (bool) $defaultExpandAll,
        'expanded' => is_array($expanded) ? array_values($expanded) : [],
        'placeholder' => $placeholderText,
        'separator' => __('ui::ui.list_separator'),
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiTree({{ $config }})"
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
            aria-haspopup="tree"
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
            aria-haspopup="tree"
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
        x-on:keydown="onKeydown($event)"
        data-slot="tree-select-content"
    >
        @if ($searchable)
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
            <ul x-ref="tree" role="tree" @if ($isMultiple) aria-multiselectable="true" @endif x-on:pointermove="onListPointerMove($event)" data-slot="tree-list">
                @include('ui::partials.tree-node', ['nodes' => $mapped, 'checkable' => (bool) $checkable])
            </ul>
            @if ($searchable)
                <div data-slot="search-empty" x-show="visibleNodeCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
            @endif
        @endif
    </div>
</div>
