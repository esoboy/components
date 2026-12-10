@blaze
@props([
    'size' => 'md',
    'value' => null,
    'min' => null,
    'max' => null,
    'weekStartsOn' => 0,
    'withSeconds' => false,
    'hourStep' => 1,
    'minuteStep' => 1,
    'secondStep' => 1,
    'clearable' => false,
    'placeholder' => null,
])
@php
    $enableSeconds = \Esoboy\Ui\Support\UiAttributes::resolveBool($withSeconds);
    $hStep = max(1, min(12, (int) $hourStep));
    $mStep = max(1, min(30, (int) $minuteStep));
    $sStep = max(1, min(30, (int) $secondStep));
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'datetime-picker',
        size: $size,
        extra: [
            'data-min' => is_string($min) && $min !== '' ? $min : null,
            'data-max' => is_string($max) && $max !== '' ? $max : null,
        ],
    );
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'mode' => 'single',
        'min' => $min,
        'max' => $max,
        'weekStartsOn' => (int) $weekStartsOn,
        'withTime' => true,
        'withSeconds' => $enableSeconds,
        'popover' => true,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.select_datetime');
    $placeholderJs = \Illuminate\Support\Js::from($placeholderText);
@endphp
<div
    x-data="uiCalendar({{ $config }})"
    x-modelable="value"
    {{ $split->rootBag($attributes) }}
>
    @include('ui::partials.picker-trigger', [
        'trigger' => $trigger ?? null,
        'fieldId' => $split->id,
        'describedBy' => $split->describedBy,
        'ariaLabel' => $split->ariaLabel,
        'ariaLabelledBy' => $split->ariaLabelledBy,
        'isDisabled' => $split->disabled,
        'isRequired' => $split->required,
        'isInvalid' => $split->invalid,
        'haspopup' => 'dialog',
        'toggleExpr' => 'toggle()',
        'leadingIcon' => 'calendar-clock',
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
        'clearShowExpr' => 'selectedList().length > 0',
        'placeholderExpr' => 'selectedList().length === 0',
        'valueTextExpr' => "displayText({$placeholderJs})",
        'initialText' => $placeholderText,
    ])

    <div
        x-ref="panel"
        wire:ignore.self
        popover="auto"
        role="dialog"
        aria-label="{{ __('ui::ui.select_datetime') }}"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="picker-content"
    >
        <div data-slot="picker-body">
            @include('ui::partials.calendar-grid', ['weekStartsOn' => (int) $weekStartsOn, 'isDisabled' => $split->disabled])
            @include('ui::partials.time-columns', [
                'hStep' => $hStep,
                'mStep' => $mStep,
                'sStep' => $sStep,
                'enableSeconds' => $enableSeconds,
                'pickMethod' => 'setTime',
                'requireHasValue' => false,
            ])
        </div>
        {{ $slot }}
    </div>
</div>
