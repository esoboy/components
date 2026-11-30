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
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'calendar-root');
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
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
    unset($meta['name'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiCalendar({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled'])->merge($meta) }}
>
    @include('ui::partials.calendar-grid', ['weekStartsOn' => (int) $weekStartsOn, 'footer' => $slot, 'isDisabled' => $isDisabled])
</div>
