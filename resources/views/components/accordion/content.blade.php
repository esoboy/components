@blaze
@aware([
    'value' => '',
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<div
    role="region"
    x-show="isOpen({{ $valJs }})"
    x-collapse
    x-cloak
    {{ $attributes->merge(['data-slot' => 'accordion-content']) }}
><div data-slot="accordion-body">{{ $slot }}</div></div>
