@blaze
@props([
    'for' => null,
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $resolvedFor = $for ?? $field?->id;
    $resolvedRequired = $attributes->has('required') ? (bool) $attributes->get('required') : ($field?->required ?? false);
    $resolvedDisabled = $attributes->has('disabled') ? (bool) $attributes->get('disabled') : ($field?->disabled ?? false);
@endphp
<x-ui::label :for="$resolvedFor" :required="$resolvedRequired" :disabled="$resolvedDisabled" {{ $attributes->except(['required', 'disabled'])->merge(['data-slot' => 'field-label']) }}>{{ $slot }}</x-ui::label>
