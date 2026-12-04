@blaze
@props([
    'name' => null,
    'size' => 'md',
    'status' => null,
    'orientation' => 'vertical',
    'disabled' => false,
    'required' => false,
])
@php
    $orientation = $orientation === 'horizontal' ? 'horizontal' : 'vertical';
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $isRequired = \Esoboy\Ui\Support\UiAttributes::resolveBool($required);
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
    unset($meta['id'], $meta['name'], $meta['disabled'], $meta['required']);
    if ($resolvedRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
@endphp
<div {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'disabled', 'required'])->merge($meta) }}>{{ $slot }}</div>
