@blaze
@props([
    'size' => 'md',
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'native-select',
        size: $size,
    );
    $wrapperAttrs = $attributes->only(['class', 'style']);
    $selectAttrs = $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'class', 'style']);
@endphp
<div {{ $wrapperAttrs->merge([
    'data-slot' => 'native-select-wrapper',
    'data-size' => $meta['data-size'],
    'data-disabled' => ! empty($meta['data-disabled']) ? true : null,
    'data-invalid' => ! empty($meta['data-invalid']) ? true : null,
]) }}><select {{ $selectAttrs->merge($meta) }}>{{ $slot }}</select><x-ui::icon name="chevron-down" size="sm" data-slot="native-select-icon" /></div>
