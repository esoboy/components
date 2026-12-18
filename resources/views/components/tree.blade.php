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
    $flat = \Esoboy\Ui\Support\DataMapper::treeIndex($mapped);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'tree', size: $size);
    $isMultipleProp = \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple);
    $isCheckable = \Esoboy\Ui\Support\UiAttributes::resolveBool($checkable);
    $isMultiple = $isMultipleProp || $isCheckable;
    $config = \Illuminate\Support\Js::from([
        'value' => $value ?? ($isMultiple ? [] : ''),
        'multiple' => $isMultipleProp,
        'checkable' => $isCheckable,
        'cascade' => \Esoboy\Ui\Support\UiAttributes::resolveBool($cascade),
        'defaultExpandAll' => \Esoboy\Ui\Support\UiAttributes::resolveBool($defaultExpandAll),
        'expanded' => is_array($expanded) ? array_values($expanded) : [],
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $optionsJson = json_encode((object) $flat, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
@endphp
<div
    x-data="uiTree({{ $config }})"
    x-modelable="value"
    x-on:keydown="onKeydown($event)"
    {{ $split->rootBag($attributes) }}
>
    <script type="application/json" x-ref="optionsData">{!! $optionsJson !!}</script>
    @include('ui::partials.tree-body', [
        'mapped' => $mapped,
        'searchable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($searchable),
        'isMultiple' => $isMultiple,
        'checkable' => $isCheckable,
        'isDisabled' => $split->disabled,
        'emptyText' => $emptyText,
        'treeId' => $split->id,
        'treeDescribedBy' => $split->describedBy,
        'treeAriaLabel' => $split->ariaLabel,
        'treeAriaLabelledBy' => $split->ariaLabelledBy,
        'treeInvalid' => $split->invalid,
        'treeRequired' => $split->required,
    ])
</div>
