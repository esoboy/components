@blaze
@props([
    'size' => 'md',
    'value' => null,
    'searchable' => true,
    'remote' => false,
    'debounce' => 200,
    'clearable' => false,
    'placeholder' => null,
    'emptyText' => null,
])
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'icon-select', size: $size);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => false,
        'remote' => \Esoboy\Ui\Support\UiAttributes::resolveBool($remote),
        'debounce' => (int) $debounce,
        'searchable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($searchable),
        'disabled' => $split['disabled'],
        'required' => $split['required'],
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.select_icon');
    $placeholderJs = \Illuminate\Support\Js::from($placeholderText);
    $hasInitialIcon = is_string($value) && \Esoboy\Ui\Support\Icons::exists($value);
@endphp
<div
    x-data="uiSelect({{ $config }})"
    x-id="['ui-icon-select-list']"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    @include('ui::partials.picker-trigger', [
        'triggerSlot' => 'icon-select-trigger',
        'valueSlot' => 'icon-select-value',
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
        'iconPreview' => true,
        'hasInitialIcon' => $hasInitialIcon,
        'initialValue' => $value,
        'actionsWrapper' => true,
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
        'clearShowExpr' => 'selectedValues().length > 0',
        'trailingIcon' => 'chevron-down',
        'trailingIconSize' => 'sm',
        'placeholderExpr' => 'selectedValues().length === 0',
        'valueTextExpr' => "summary({$placeholderJs})",
        'initialText' => $value ?: $placeholderText,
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
        data-slot="icon-select-content"
    >
        <?php if ($searchable): ?>
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'role' => 'searchbox',
                'ariaControls' => "\$id('ui-icon-select-list')",
                'keydown' => 'onSearchKeydown($event)',
            ])
        <?php endif; ?>
        <div x-ref="list" x-bind:id="$id('ui-icon-select-list')" role="listbox" data-slot="icon-select-list" x-on:pointermove="onListPointerMove($event)">{{ $slot }}</div>
        <div data-slot="select-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    </div>
</div>
