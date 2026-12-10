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
@php
    $mapped = \Esoboy\Ui\Support\DataMapper::tree($options, $optionValue, $optionLabel, $optionChildren, $optionDisabled);
    $flat = \Esoboy\Ui\Support\DataMapper::flattenTree($mapped);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'tree-select', size: $size);
    $isMultipleProp = \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple);
    $isCheckable = \Esoboy\Ui\Support\UiAttributes::resolveBool($checkable);
    $isMultiple = $isMultipleProp || $isCheckable;
    $placeholderText = $placeholder ?? __('ui::ui.select');
    $config = \Illuminate\Support\Js::from([
        'value' => $value ?? ($isMultiple ? [] : ''),
        'multiple' => $isMultipleProp,
        'checkable' => $isCheckable,
        'cascade' => \Esoboy\Ui\Support\UiAttributes::resolveBool($cascade),
        'popover' => true,
        'defaultExpandAll' => \Esoboy\Ui\Support\UiAttributes::resolveBool($defaultExpandAll),
        'expanded' => is_array($expanded) ? array_values($expanded) : [],
        'placeholder' => $placeholderText,
        'separator' => __('ui::ui.list_separator'),
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $optionsJson = json_encode($flat, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
@endphp
<div
    x-data="uiTree({{ $config }})"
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
        'haspopup' => 'tree',
        'toggleExpr' => 'toggle()',
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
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
        x-on:keydown="onKeydown($event)"
        data-slot="tree-select-content"
    >
        @include('ui::partials.tree-body', [
            'mapped' => $mapped,
            'searchable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($searchable),
            'isMultiple' => $isMultiple,
            'checkable' => $isCheckable,
            'isDisabled' => $split->disabled,
            'emptyText' => $emptyText,
        ])
    </div>
</div>
