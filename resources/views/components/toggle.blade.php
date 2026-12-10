@blaze
@props([
    'variant' => 'default',
    'size' => 'md',
    'pressed' => false,
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'toggle',
        size: $size,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::BUTTON,
        extra: [
            'data-variant' => \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'outline']),
            'type' => 'button',
        ],
    );
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || ($attributes->has('required') && \Esoboy\Ui\Support\UiAttributes::resolveBool($attributes->get('required')));
    unset($meta['name'], $meta['required']);
    if ($isRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
    $config = \Illuminate\Support\Js::from([
        'pressed' => \Esoboy\Ui\Support\UiAttributes::resolveBool($pressed),
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<button
    x-data="uiToggle({{ $config }})"
    x-modelable="pressed"
    x-on:click="toggle()"
    x-bind:aria-pressed="String(pressed)"
    x-bind:data-pressed="pressed ? '' : null"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required'])->merge($meta) }}
>{{ $slot }}</button>
