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
    $wrapperKeys = array_values(array_filter(
        array_keys($attributes->getAttributes()),
        static fn (string $key): bool => in_array($key, ['class', 'style', 'wire:key', 'x-show', 'x-cloak', 'hidden'], true)
            || str_starts_with($key, 'x-transition'),
    ));
    $wrapperAttrs = $attributes->only($wrapperKeys);
    $selectAttrs = $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), ...$wrapperKeys]);
@endphp
<div {{ $wrapperAttrs->merge([
    'data-slot' => 'native-select-wrapper',
    'data-size' => $meta['data-size'],
    'data-disabled' => ! empty($meta['data-disabled']) ? true : null,
    'data-invalid' => ! empty($meta['data-invalid']) ? true : null,
]) }}><select {{ $selectAttrs->merge($meta) }}>{{ $slot }}</select><x-ui::icon name="chevron-down" size="sm" data-slot="native-select-icon" /></div>
