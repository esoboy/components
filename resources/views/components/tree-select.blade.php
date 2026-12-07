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
        'disabled' => $split['disabled'],
        'required' => $split['required'],
    ]);
@endphp
<div
    x-data="uiTree({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <script type="application/json" x-ref="optionsData">{!! json_encode($flat, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) !!}</script>
    @include('ui::partials.picker-trigger', [
        'trigger' => $trigger ?? null,
        'fieldId' => $split['id'],
        'describedBy' => $split['describedBy'],
        'ariaLabel' => $split['ariaLabel'],
        'ariaLabelledBy' => $split['ariaLabelledBy'],
        'isDisabled' => $split['disabled'],
        'isRequired' => $split['required'],
        'isInvalid' => $split['invalid'],
        'haspopup' => 'tree',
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
            'searchable' => (bool) $searchable,
            'isMultiple' => $isMultiple,
            'checkable' => (bool) $checkable,
            'isDisabled' => $split['disabled'],
            'emptyText' => $emptyText,
        ])
    </div>
</div>
