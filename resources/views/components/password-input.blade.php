@blaze
@props([
    'size' => 'md',
])
@php
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'input',
        size: $size,
        extra: [
            'type' => 'password',
            'x-bind:type' => "revealed ? 'text' : 'password'",
        ],
    );
    $isDisabled = ! empty($meta['data-disabled']);
    $wrapperKeys = array_values(array_filter(
        array_keys($attributes->getAttributes()),
        static fn (string $key): bool => in_array($key, ['class', 'style', 'wire:key', 'x-show', 'x-cloak', 'hidden'], true)
            || str_starts_with($key, 'x-transition'),
    ));
    $wrapperAttrs = $attributes->only($wrapperKeys);
    $inputAttrs = $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), ...$wrapperKeys]);
    $toggleAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $isDisabled]);
@endphp
<div {{ $wrapperAttrs->merge([
    'data-slot' => 'password-input',
    'data-size' => $meta['data-size'],
    'data-disabled' => $isDisabled ? true : null,
    'x-data' => 'uiPassword()',
]) }}>
    <input {{ $inputAttrs->merge($meta) }} />
    <button
        type="button"
        data-slot="password-input-toggle"
        {{ $toggleAttrs }}
        x-on:click="toggle()"
        x-bind:aria-pressed="String(revealed)"
        aria-label="{{ __('ui::ui.password_visibility') }}"
    >
        <x-ui::icon name="eye" size="sm" x-show="!revealed" />
        <x-ui::icon name="eye-off" size="sm" x-show="revealed" x-cloak />
    </button>
</div>
