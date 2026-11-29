@blaze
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $explicitName = $attributes->get('name');
    $explicitBag = $attributes->get('error-bag');
    $key = is_string($explicitName) && $explicitName !== '' ? $explicitName : $field?->errorKey;
    $bag = is_string($explicitBag) && $explicitBag !== '' ? $explicitBag : ($field?->errorBag ?? 'default');
    $message = $slot->isNotEmpty() ? null : \Esoboy\Ui\Support\FieldError::firstMessage($key, $bag);
@endphp
@if ($slot->isNotEmpty() || $message !== null)
<div {{ $attributes->except(['name', 'error-bag'])->merge(['data-slot' => 'field-error', 'id' => $field?->errorId, 'role' => 'alert']) }}>{{ $slot->isNotEmpty() ? $slot : $message }}</div>
@endif
