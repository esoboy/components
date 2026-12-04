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
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'tree', size: $size);
    $isDisabled = $split['disabled'];
    $isRequired = $split['required'];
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
@endphp
<div
    x-data="uiTree({{ $config }})"
    x-modelable="value"
    x-on:keydown="onKeydown($event)"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <script type="application/json" x-ref="optionsData">{!! json_encode($flat, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) !!}</script>
    @include('ui::partials.tree-body', [
        'mapped' => $mapped,
        'searchable' => (bool) $searchable,
        'isMultiple' => $isMultiple,
        'checkable' => (bool) $checkable,
        'isDisabled' => $isDisabled,
        'emptyText' => $emptyText,
        'treeId' => $split['id'],
        'treeDescribedBy' => $split['describedBy'],
        'treeAriaLabel' => $split['ariaLabel'],
        'treeAriaLabelledBy' => $split['ariaLabelledBy'],
        'treeInvalid' => $split['invalid'],
        'treeRequired' => $isRequired,
    ])
</div>
