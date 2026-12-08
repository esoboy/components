@blaze
@aware([
    'value' => '',
    'disabled' => false,
])
@php
    $valJs = \Illuminate\Support\Js::from((string) $value);
@endphp
<div
    role="button"
    tabindex="{{ $disabled ? '-1' : '0' }}"
    x-bind:id="$id('ui-accordion') + '-trigger'"
    x-bind:aria-controls="$id('ui-accordion') + '-content'"
    x-on:click="if (!$el.hasAttribute('data-disabled')) toggle({{ $valJs }})"
    x-on:keydown="onTriggerKeydown($event, {{ $valJs }})"
    x-bind:aria-expanded="String(isOpen({{ $valJs }}))"
    {{ $attributes->merge([
        'data-slot' => 'accordion-trigger',
        'data-disabled' => $disabled ? true : null,
        'aria-disabled' => $disabled ? 'true' : null,
    ]) }}
><span>{{ $slot }}</span><x-ui::icon name="chevron-down" size="sm" data-slot="accordion-chevron" /></div>
