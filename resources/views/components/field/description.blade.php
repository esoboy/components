@blaze
@php
    $field = \Esoboy\Ui\Support\FieldContext::current();
@endphp
<p {{ $attributes->merge(['data-slot' => 'field-description', 'id' => $field?->descriptionId]) }}>{{ $slot }}</p>
