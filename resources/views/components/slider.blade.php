@blaze
@props([
    'size' => 'md',
    'status' => null,
    'value' => 0,
    'min' => 0,
    'max' => 100,
    'step' => 1,
    'range' => false,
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
    $isRange = (bool) $range || is_array($value);
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'slider', size: $size, status: $status, field: $field);
    $isDisabled = ! empty($meta['data-disabled']);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'min' => (float) $min,
        'max' => (float) $max,
        'step' => (float) $step,
        'range' => $isRange,
        'disabled' => $isDisabled,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled']);
@endphp
<div
    x-data="uiSlider({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    <div
        x-ref="track"
        data-slot="slider-track"
        x-on:pointerdown="onTrackPointerDown($event)"
        x-on:pointermove="onTrackPointerMove($event)"
        x-on:pointerup="onTrackPointerUp()"
        x-on:pointercancel="onTrackPointerUp()"
    >
        <div data-slot="slider-range" x-bind:style="rangeStyle()"></div>
        <button
            type="button"
            role="slider"
            data-slot="slider-thumb"
            @if ($isDisabled) disabled @endif
            aria-valuemin="{{ $min }}"
            aria-valuemax="{{ $max }}"
            x-bind:aria-valuenow="values()[0]"
            aria-label="{{ __('ui::ui.slider_value', ['number' => 1]) }}"
            x-bind:style="`inset-inline-start: ${percent(values()[0])}%`"
            x-on:keydown="onThumbKeydown(0, $event)"
        ></button>
        @if ($isRange)
            <button
                type="button"
                role="slider"
                data-slot="slider-thumb"
                @if ($isDisabled) disabled @endif
                aria-valuemin="{{ $min }}"
                aria-valuemax="{{ $max }}"
                x-bind:aria-valuenow="values()[1]"
                aria-label="{{ __('ui::ui.slider_value', ['number' => 2]) }}"
                x-bind:style="`inset-inline-start: ${percent(values()[1])}%`"
                x-on:keydown="onThumbKeydown(1, $event)"
            ></button>
        @endif
    </div>
</div>
