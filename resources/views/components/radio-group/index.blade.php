@blaze
@props([
    'name' => null,
    'value' => null,
    'size' => 'md',
    'status' => null,
    'orientation' => 'vertical',
    'disabled' => false,
    'required' => false,
])
@php
    $orientation = \Esoboy\Ui\Support\UiAttributes::enum($orientation, ['vertical', 'horizontal'], 'vertical');
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $isRequired = \Esoboy\Ui\Support\UiAttributes::resolveBool($required);
    $hasModel = \Esoboy\Ui\Support\FormControl::hasWireModel($attributes) || $value !== null;
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'radio-group',
        size: $size,
        status: $status,
        disabled: $isDisabled,
        extra: [
            'role' => 'radiogroup',
            'data-orientation' => $orientation,
        ],
    );
    $resolvedRequired = $isRequired || ! empty($meta['required']);
    unset($meta['name'], $meta['disabled'], $meta['required']);
    if ($resolvedRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
    if ($hasModel) {
        $meta['x-data'] = 'uiRadioGroup('.\Illuminate\Support\Js::from([
            'value' => $value !== null ? (string) $value : null,
            'disabled' => ! empty($meta['data-disabled']),
        ]).')';
        $meta['x-modelable'] = 'value';
    }
@endphp
<div {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'disabled', 'required'])->merge($meta) }}>{{ $slot }}</div>
