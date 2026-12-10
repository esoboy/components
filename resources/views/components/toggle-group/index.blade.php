@blaze
@props([
    'variant' => 'default',
    'size' => 'md',
    'value' => null,
    'multiple' => false,
    'orientation' => 'horizontal',
    'disabled' => false,
])
@php
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'toggle-group',
        size: $size,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::BUTTON,
        disabled: \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled),
        extra: [
            'data-variant' => \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'outline']),
            'role' => 'group',
            'data-orientation' => $orientation,
        ],
    );
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || ($attributes->has('required') && \Esoboy\Ui\Support\UiAttributes::resolveBool($attributes->get('required')));
    unset($meta['name'], $meta['required'], $meta['disabled'], $meta['aria-invalid']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple),
        'orientation' => $orientation,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<div
    x-data="uiToggleGroup({{ $config }})"
    x-modelable="value"
    x-on:keydown="onGroupKeydown($event)"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled', 'aria-invalid'])->merge($meta) }}
>{{ $slot }}</div>
