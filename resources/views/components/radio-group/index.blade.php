@blaze
@props([
    'size' => 'md',
    'status' => null,
    'orientation' => 'vertical',
])
@php
    $orientation = $orientation === 'horizontal' ? 'horizontal' : 'vertical';
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'radio-group',
        size: $size,
        status: $status,
        extra: [
            'role' => 'radiogroup',
            'data-orientation' => $orientation,
        ],
    );
    unset($meta['id'], $meta['name'], $meta['disabled'], $meta['required']);
@endphp
<div {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'disabled', 'required'])->merge($meta) }}>{{ $slot }}</div>
