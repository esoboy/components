@blaze
@props([
    'for' => null,
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $resolvedFor = $for ?? $field?->id;
    $resolvedRequired = $attributes->has('required') ? (bool) $attributes->get('required') : ($field?->required ?? false);
    $resolvedDisabled = $attributes->has('disabled') ? (bool) $attributes->get('disabled') : ($field?->disabled ?? false);
@endphp
<x-ui::label :for="$resolvedFor" :required="$resolvedRequired" :disabled="$resolvedDisabled" {{ $attributes->except(['required', 'disabled'])->merge(['data-slot' => 'field-label']) }}>{{ $slot }}</x-ui::label>
