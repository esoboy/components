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
@aware([
    'id' => null,
    'name' => null,
    'errorKey' => null,
    'errorBag' => 'default',
    'invalid' => null,
    'disabled' => false,
    'required' => false,
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'number-input', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'min' => $min,
        'max' => $max,
        'step' => (float) $step,
        'precision' => $precision,
        'disabled' => $isDisabled,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled']);
@endphp
<div
    x-data="uiNumberInput({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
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
        @if ($isRequired) required @endif
        @if ($min !== null) aria-valuemin="{{ $min }}" @endif
        @if ($max !== null) aria-valuemax="{{ $max }}" @endif
        x-bind:aria-valuenow="value"
        x-bind:value="value"
        x-on:change="commit($event.target.value)"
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
