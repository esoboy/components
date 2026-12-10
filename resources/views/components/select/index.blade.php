@blaze
@props([
    'size' => 'md',
    'value' => null,
    'multiple' => false,
    'searchable' => false,
    'remote' => false,
    'debounce' => 200,
    'clearable' => false,
    'placeholder' => null,
    'displayValue' => null,
    'emptyText' => null,
])
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'select', size: $size);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple),
        'remote' => \Esoboy\Ui\Support\UiAttributes::resolveBool($remote),
        'debounce' => (int) $debounce,
        'searchable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($searchable),
        'disabled' => $split['disabled'],
        'required' => $split['required'],
        'displayValue' => $displayValue ?? '',
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.select');
    $placeholderJs = \Illuminate\Support\Js::from($placeholderText);
    $sepJs = \Illuminate\Support\Js::from(__('ui::ui.list_separator'));
@endphp
<div
    x-data="uiSelect({{ $config }})"
    x-id="['ui-select-list']"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    @include('ui::partials.picker-trigger', [
        'triggerSlot' => 'select-trigger',
        'valueSlot' => 'select-value',
        'trigger' => $trigger ?? null,
        'fieldId' => $split['id'],
        'describedBy' => $split['describedBy'],
        'ariaLabel' => $split['ariaLabel'],
        'ariaLabelledBy' => $split['ariaLabelledBy'],
        'isDisabled' => $split['disabled'],
        'isRequired' => $split['required'],
        'isInvalid' => $split['invalid'],
        'haspopup' => 'listbox',
        'toggleExpr' => 'togglePanel()',
        'actionsWrapper' => true,
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
        'clearShowExpr' => 'selectedValues().length > 0',
        'trailingIcon' => 'chevron-down',
        'trailingIconSize' => 'sm',
        'placeholderExpr' => 'selectedValues().length === 0 && !displayValue',
        'valueTextExpr' => "summary({$placeholderJs}, {$sepJs})",
        'initialText' => $displayValue ?: $placeholderText,
    ])

    <div
        x-ref="panel"
        wire:ignore.self
        popover="auto"
        tabindex="-1"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="select-content"
    >
        <?php if ($searchable): ?>
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'role' => 'searchbox',
                'ariaControls' => "\$id('ui-select-list')",
                'keydown' => 'onSearchKeydown($event)',
            ])
        <?php endif; ?>
        <div
            x-ref="list"
            x-bind:id="$id('ui-select-list')"
            role="listbox"
            aria-multiselectable="{{ $multiple ? 'true' : 'false' }}"
            data-slot="select-list"
            x-on:pointermove="onListPointerMove($event)"
        >
            {{ $slot }}
            <div data-slot="select-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
        </div>
    </div>
</div>
