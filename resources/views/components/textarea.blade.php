@blaze
@props([
    'size' => 'md',
    'value' => null,
    'resize' => 'vertical',
    'autogrow' => false,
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
    $resize = in_array($resize, ['none', 'vertical', 'horizontal', 'both'], true) ? $resize : 'vertical';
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
        slot: 'textarea',
        size: $size,
        field: $field,
        extra: [
            'data-resize' => $resize,
            'data-autogrow' => $autogrow ? true : null,
        ],
    );
    $resolvedValue = $slot->isEmpty() && ! \Esoboy\Ui\Support\FormControl::hasWireModel($attributes)
        ? $value
        : null;
@endphp
<textarea {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }}>@if ($slot->isNotEmpty()){{ $slot }}@elseif ($resolvedValue !== null){{ $resolvedValue }}@endif</textarea>
