@blaze
@props([
    'value' => null,
    'mode' => 'single',
    'min' => null,
    'max' => null,
    'weekStartsOn' => 0,
])
@php
    $mode = in_array($mode, ['single', 'range', 'multiple'], true) ? $mode : 'single';
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'calendar-root');
    $isDisabled = $split['disabled'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'mode' => $mode,
        'min' => $min,
        'max' => $max,
        'weekStartsOn' => (int) $weekStartsOn,
        'popover' => false,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<div
    x-data="uiCalendar({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    @include('ui::partials.calendar-grid', [
        'weekStartsOn' => (int) $weekStartsOn,
        'footer' => $slot,
        'isDisabled' => $isDisabled,
        'gridId' => $split['id'],
        'gridDescribedBy' => $split['describedBy'],
        'gridInvalid' => $split['invalid'],
        'gridRequired' => $isRequired,
    ])
</div>
