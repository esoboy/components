@blaze
@props([
    'name' => null,
    'errorKey' => null,
    'errorBag' => null,
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $key = (is_string($errorKey) && $errorKey !== '')
        ? $errorKey
        : ((is_string($name) && $name !== '') ? $name : $field?->errorKey);
    $bag = (is_string($errorBag) && $errorBag !== '') ? $errorBag : ($field?->errorBag ?? 'default');
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $message = $hasSlot ? null : \Esoboy\Ui\Support\FieldError::firstMessage($key, $bag);
@endphp
<?php if ($hasSlot || $message !== null): ?>
<div {{ $attributes->merge(['data-slot' => 'field-error', 'id' => $field?->errorId, 'role' => 'alert']) }}>{{ $hasSlot ? $slot : $message }}</div>
<?php endif; ?>
