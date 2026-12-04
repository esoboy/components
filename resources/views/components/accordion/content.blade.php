@blaze
@aware([
    'value' => '',
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<div
    role="region"
    x-bind:id="$id('ui-accordion') + '-content'"
    x-bind:aria-labelledby="$id('ui-accordion') + '-trigger'"
    x-show="isOpen({{ $valJs }})"
    x-collapse
    x-cloak
    {{ $attributes->merge(['data-slot' => 'accordion-content']) }}
><div data-slot="accordion-body">{{ $slot }}</div></div>
