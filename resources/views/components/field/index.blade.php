@blaze
@props([
    'name' => null,
    'id' => null,
    'errorKey' => null,
    'errorBag' => 'default',
    'invalid' => null,
    'disabled' => false,
    'required' => false,
    'orientation' => 'vertical',
])
@php
    $orientation = in_array($orientation, ['vertical', 'horizontal', 'responsive'], true) ? $orientation : 'vertical';
    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $slotHtml = \Esoboy\Ui\Support\FieldContext::finalizeSlot((string) $slot, $field);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'field',
    'data-orientation' => $orientation,
    'data-invalid' => $field?->invalid ? true : null,
    'data-disabled' => $field?->disabled ? true : null,
    'role' => 'group',
]) }}>{{ $slotHtml }}</div>
