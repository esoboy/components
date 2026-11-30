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
@php
    $mapped = \Esoboy\Ui\Support\DataMapper::tree($options, $optionValue, $optionLabel, $optionChildren, $optionDisabled);
    $flat = \Esoboy\Ui\Support\DataMapper::flattenTree($mapped);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'tree', size: $size);
    $isDisabled = ! empty($meta['data-disabled']);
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
        'disabled' => $isDisabled,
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
    @include('ui::partials.tree-body', [
        'mapped' => $mapped,
        'searchable' => (bool) $searchable,
        'isMultiple' => $isMultiple,
        'checkable' => (bool) $checkable,
        'isDisabled' => $isDisabled,
        'emptyText' => $emptyText,
    ])
</div>
