@blaze
@props([
    'size' => 'md',
    'value' => '',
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
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'time-picker', size: $size);
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'withSeconds' => $enableSeconds,
        'disabled' => $split['disabled'],
        'required' => $split['required'],
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.select_time');
    $placeholderJs = \Illuminate\Support\Js::from($placeholderText);
@endphp
<div
    x-data="uiTimePicker({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    @include('ui::partials.picker-trigger', [
        'trigger' => $trigger ?? null,
        'fieldId' => $split['id'],
        'describedBy' => $split['describedBy'],
        'ariaLabel' => $split['ariaLabel'],
        'ariaLabelledBy' => $split['ariaLabelledBy'],
        'isDisabled' => $split['disabled'],
        'isRequired' => $split['required'],
        'isInvalid' => $split['invalid'],
        'haspopup' => 'dialog',
        'toggleExpr' => 'togglePanel()',
        'leadingIcon' => 'clock',
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
        'clearShowExpr' => 'Boolean(value)',
        'placeholderExpr' => '!value',
        'valueTextExpr' => "value || {$placeholderJs}",
        'initialText' => $value ?: $placeholderText,
    ])

    <div
        x-ref="panel"
        wire:ignore.self
        popover="auto"
        role="dialog"
        aria-label="{{ __('ui::ui.select_time') }}"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="picker-content"
        data-time-only
    >
        <div data-slot="time-header" role="group" aria-label="{{ __('ui::ui.select_time') }}">
            <button type="button" data-slot="time-segment" x-on:click="focusUnit('hour')" aria-label="{{ __('ui::ui.hour') }}">
                <span data-slot="time-segment-value" x-text="hasValue ? hour : '--'">--</span>
                <span data-slot="time-segment-unit">{{ __('ui::ui.hour') }}</span>
            </button>
            <span data-slot="time-separator" aria-hidden="true">:</span>
            <button type="button" data-slot="time-segment" x-on:click="focusUnit('minute')" aria-label="{{ __('ui::ui.minute') }}">
                <span data-slot="time-segment-value" x-text="hasValue ? minute : '--'">--</span>
                <span data-slot="time-segment-unit">{{ __('ui::ui.minute') }}</span>
            </button>
            <?php if ($enableSeconds): ?>
                <span data-slot="time-separator" aria-hidden="true">:</span>
                <button type="button" data-slot="time-segment" x-on:click="focusUnit('second')" aria-label="{{ __('ui::ui.second') }}">
                    <span data-slot="time-segment-value" x-text="hasValue ? second : '--'">--</span>
                    <span data-slot="time-segment-unit">{{ __('ui::ui.second') }}</span>
                </button>
            <?php endif; ?>
        </div>
        <div data-slot="picker-body">
            @include('ui::partials.time-columns', [
                'hStep' => $hStep,
                'mStep' => $mStep,
                'sStep' => $sStep,
                'enableSeconds' => $enableSeconds,
                'pickMethod' => 'pick',
                'requireHasValue' => true,
            ])
        </div>
        {{ $slot }}
    </div>
</div>
