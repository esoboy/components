@blaze
@props([
    'size' => 'md',
    'value' => null,
    'min' => null,
    'max' => null,
    'step' => 1,
    'precision' => null,
    'placeholder' => null,
])
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'number-input', size: $size);
    $fieldId = $split['id'];
    $describedBy = $split['describedBy'];
    $isDisabled = $split['disabled'];
    $isInvalid = $split['invalid'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'min' => $min,
        'max' => $max,
        'step' => (float) $step,
        'precision' => $precision,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<div
    x-data="uiNumberInput({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <button
        type="button"
        data-slot="number-input-step"
        data-direction="decrease"
        x-bind:disabled="!canDecrease()"
        x-on:click="stepBy(-1)"
        aria-label="{{ __('ui::ui.decrease') }}"
    ><x-ui::icon name="minus" size="xs" /></button>
    <input
        x-ref="input"
        type="text"
        inputmode="decimal"
        role="spinbutton"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($placeholder !== null) placeholder="{{ $placeholder }}" @endif
        @if ($isDisabled) disabled @endif
        @if ($isRequired) required aria-required="true" @endif
        @if ($isInvalid) aria-invalid="true" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        @if ($split['ariaLabel']) aria-label="{{ $split['ariaLabel'] }}" @endif
        @if ($split['ariaLabelledBy']) aria-labelledby="{{ $split['ariaLabelledBy'] }}" @endif
        @if ($min !== null) aria-valuemin="{{ $min }}" @endif
        @if ($max !== null) aria-valuemax="{{ $max }}" @endif
        x-bind:aria-valuenow="value"
        x-bind:value="value"
        x-on:change.stop="commit($event.target.value)"
        x-on:keydown.arrow-up.prevent="stepBy(1)"
        x-on:keydown.arrow-down.prevent="stepBy(-1)"
        data-slot="number-input-field"
    />
    <button
        type="button"
        data-slot="number-input-step"
        data-direction="increase"
        x-bind:disabled="!canIncrease()"
        x-on:click="stepBy(1)"
        aria-label="{{ __('ui::ui.increase') }}"
    ><x-ui::icon name="plus" size="xs" /></button>
</div>
