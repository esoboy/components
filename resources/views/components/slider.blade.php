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
@php
    $isRange = (bool) $range || is_array($value);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'slider', size: $size, status: $status);
    $fieldId = $split['id'];
    $describedBy = $split['describedBy'];
    $isDisabled = $split['disabled'];
    $isInvalid = $split['invalid'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'min' => (float) $min,
        'max' => (float) $max,
        'step' => (float) $step,
        'range' => $isRange,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<div
    x-data="uiSlider({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <div
        x-ref="track"
        data-slot="slider-track"
        x-on:pointerdown="onTrackPointerDown($event)"
        x-on:pointermove="onTrackPointerMove($event)"
        x-on:pointerup="onTrackPointerUp($event)"
        x-on:pointercancel="onTrackPointerUp($event)"
    >
        <div data-slot="slider-range" x-bind:style="rangeStyle()"></div>
        <button
            type="button"
            role="slider"
            data-slot="slider-thumb"
            @if ($fieldId) id="{{ $fieldId }}" @endif
            @if ($isDisabled) disabled @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
            aria-valuemin="{{ $min }}"
            aria-valuemax="{{ $max }}"
            x-bind:aria-valuenow="values()[0]"
            @if ($split['ariaLabelledBy'] && ! $isRange)
                aria-labelledby="{{ $split['ariaLabelledBy'] }}"
            @else
                aria-label="{{ ! $isRange && $split['ariaLabel'] ? $split['ariaLabel'] : __('ui::ui.slider_value', ['number' => 1]) }}"
            @endif
            x-bind:style="`inset-inline-start: ${percent(values()[0])}%`"
            x-on:keydown="onThumbKeydown(0, $event)"
        ></button>
        @if ($isRange)
            <button
                type="button"
                role="slider"
                data-slot="slider-thumb"
                @if ($isDisabled) disabled @endif
                @if ($isInvalid) aria-invalid="true" @endif
                @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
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
