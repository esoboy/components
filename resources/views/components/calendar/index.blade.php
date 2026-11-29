@blaze
@props([
    'value' => null,
    'mode' => 'single',
    'min' => null,
    'max' => null,
    'weekStartsOn' => 0,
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
    $mode = in_array($mode, ['single', 'range', 'multiple'], true) ? $mode : 'single';
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'calendar-root', field: $field);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'mode' => $mode,
        'min' => $min,
        'max' => $max,
        'weekStartsOn' => (int) $weekStartsOn,
        'popover' => false,
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiCalendar({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    @include('ui::partials.calendar-grid', ['weekStartsOn' => (int) $weekStartsOn, 'footer' => $slot])
</div>
