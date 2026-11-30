@blaze
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $explicitName = $attributes->get('name');
    $explicitBag = $attributes->get('error-bag');
    $key = is_string($explicitName) && $explicitName !== '' ? $explicitName : $field?->errorKey;
    $bag = is_string($explicitBag) && $explicitBag !== '' ? $explicitBag : ($field?->errorBag ?? 'default');
    $message = $slot->isNotEmpty() ? null : \Esoboy\Ui\Support\FieldError::firstMessage($key, $bag);
@endphp
@if ($slot->isNotEmpty() || $message !== null)
<div {{ $attributes->except(['name', 'error-bag'])->merge(['data-slot' => 'field-error', 'id' => $field?->errorId, 'role' => 'alert']) }}>{{ $slot->isNotEmpty() ? $slot : $message }}</div>
@endif
