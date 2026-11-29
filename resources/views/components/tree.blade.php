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
    'defaultExpandAll' => false,
    'expanded' => [],
    'size' => 'md',
    'emptyText' => null,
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
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'tree', size: $size, field: $field);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $isMultiple = (bool) $multiple || (bool) $checkable;
    $config = \Illuminate\Support\Js::from([
        'nodes' => $flat,
        'value' => $value ?? ($isMultiple ? [] : ''),
        'multiple' => (bool) $multiple,
        'checkable' => (bool) $checkable,
        'cascade' => (bool) $cascade,
        'defaultExpandAll' => (bool) $defaultExpandAll,
        'expanded' => is_array($expanded) ? array_values($expanded) : [],
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiTree({{ $config }})"
    x-modelable="value"
    x-on:keydown="onKeydown($event)"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled'])->merge($meta) }}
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
