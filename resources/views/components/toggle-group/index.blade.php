@blaze
@props([
    'variant' => 'default',
    'size' => 'md',
    'value' => null,
    'multiple' => false,
    'orientation' => 'horizontal',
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
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'toggle-group',
        size: $size,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::BUTTON,
        disabled: (bool) $disabled,
        field: $field,
        extra: [
            'data-variant' => \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'outline']),
            'role' => 'group',
            'data-orientation' => $orientation,
        ],
    );
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    unset($meta['name'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => (bool) $multiple,
        'orientation' => $orientation,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<div
    x-data="uiToggleGroup({{ $config }})"
    x-modelable="value"
    x-on:keydown="onGroupKeydown($event)"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled'])->merge($meta) }}
>{{ $slot }}</div>
