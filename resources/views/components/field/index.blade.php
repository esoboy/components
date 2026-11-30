@php
    $slotHtml = \Esoboy\Ui\Support\FieldContext::finalizeSlot((string) $slot, $field);
    \Esoboy\Ui\Support\FieldContext::pop($fieldScopeId);
@endphp
<div {{ $attributes->merge([
    'data-slot' => 'field',
    'data-orientation' => $orientation,
    'data-invalid' => $field?->invalid ? true : null,
    'data-disabled' => $field?->disabled ? true : null,
    'role' => 'group',
]) }}>{{ $slotHtml }}</div>
