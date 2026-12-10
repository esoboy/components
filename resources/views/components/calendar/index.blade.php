@blaze
@props([
    'value' => null,
    'mode' => 'single',
    'min' => null,
    'max' => null,
    'weekStartsOn' => 0,
])
@php
    $mode = \Esoboy\Ui\Support\UiAttributes::enum($mode, ['single', 'range', 'multiple'], 'single');
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'calendar-root',
        extra: [
            'data-min' => is_string($min) && $min !== '' ? $min : null,
            'data-max' => is_string($max) && $max !== '' ? $max : null,
        ],
    );
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'mode' => $mode,
        'min' => $min,
        'max' => $max,
        'weekStartsOn' => (int) $weekStartsOn,
        'popover' => false,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
@endphp
<div
    x-data="uiCalendar({{ $config }})"
    x-modelable="value"
    {{ $split->rootBag($attributes) }}
>
    @include('ui::partials.calendar-grid', [
        'weekStartsOn' => (int) $weekStartsOn,
        'footer' => $slot,
        'isDisabled' => $split->disabled,
        'gridId' => $split->id,
        'gridDescribedBy' => $split->describedBy,
        'gridAriaLabel' => $split->ariaLabel,
        'gridAriaLabelledBy' => $split->ariaLabelledBy,
        'gridInvalid' => $split->invalid,
        'gridRequired' => $split->required,
    ])
</div>
