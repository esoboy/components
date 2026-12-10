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
    $isRange = \Esoboy\Ui\Support\UiAttributes::resolveBool($range) || is_array($value);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'slider',
        size: $size,
        status: $status,
        extra: [
            'data-min' => (string) (float) $min,
            'data-max' => (string) (float) $max,
            'data-step' => (string) (float) $step,
        ],
    );
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'min' => (float) $min,
        'max' => (float) $max,
        'step' => (float) $step,
        'range' => $isRange,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $sharedThumbAttrs = [
        'disabled' => $split->disabled,
        'aria-invalid' => $split->invalid ? 'true' : null,
        'aria-describedby' => $split->describedBy,
    ];
    $firstThumbAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $split->id,
        ...$sharedThumbAttrs,
        ...($split->ariaLabelledBy && ! $isRange
            ? ['aria-labelledby' => $split->ariaLabelledBy]
            : ['aria-label' => ! $isRange && $split->ariaLabel ? $split->ariaLabel : __('ui::ui.slider_value', ['number' => 1])]),
    ]);
    $secondThumbAttrs = \Esoboy\Ui\Support\UiAttributes::bag($sharedThumbAttrs);
@endphp
<div
    x-data="uiSlider({{ $config }})"
    x-modelable="value"
    {{ $split->rootBag($attributes) }}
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
            {{ $firstThumbAttrs }}
            aria-valuemin="{{ $min }}"
            aria-valuemax="{{ $max }}"
            x-bind:aria-valuenow="values()[0]"
            x-bind:style="`inset-inline-start: ${percent(values()[0])}%`"
            x-on:keydown="onThumbKeydown(0, $event)"
        ></button>
        <?php if ($isRange): ?>
            <button
                type="button"
                role="slider"
                data-slot="slider-thumb"
                {{ $secondThumbAttrs }}
                aria-valuemin="{{ $min }}"
                aria-valuemax="{{ $max }}"
                x-bind:aria-valuenow="values()[1]"
                aria-label="{{ __('ui::ui.slider_value', ['number' => 2]) }}"
                x-bind:style="`inset-inline-start: ${percent(values()[1])}%`"
                x-on:keydown="onThumbKeydown(1, $event)"
            ></button>
        <?php endif; ?>
    </div>
</div>
