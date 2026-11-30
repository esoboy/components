@blaze
@props([
    'size' => 'md',
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $field = \Esoboy\Ui\Support\FieldContext::current();
    $rawDisabled = $attributes->get('disabled');
    $attrDisabled = $attributes->has('disabled')
        && $rawDisabled !== false
        && $rawDisabled !== null
        && ! (is_string($rawDisabled) && strtolower(trim($rawDisabled)) === 'false');
    $isDisabled = $attrDisabled || ($field?->disabled ?? false);
    $wrapperAttrs = $attributes->only(['class', 'style']);
    $inputAttrs = $attributes->except(['class', 'style']);
@endphp
<div {{ $wrapperAttrs->merge([
    'data-slot' => 'password-input',
    'data-size' => $resolvedSize,
    'data-disabled' => $isDisabled ? true : null,
    'x-data' => 'uiPassword()',
]) }}>
    <x-ui::input
        type="password"
        :size="$resolvedSize"
        x-bind:type="revealed ? 'text' : 'password'"
        {{ $inputAttrs }}
    />
    <button
        type="button"
        data-slot="password-input-toggle"
        @if ($isDisabled) disabled @endif
        x-on:click="toggle()"
        x-bind:aria-pressed="String(revealed)"
        aria-label="{{ __('ui::ui.password_visibility') }}"
    >
        <x-ui::icon name="eye" size="sm" x-show="!revealed" />
        <x-ui::icon name="eye-off" size="sm" x-show="revealed" x-cloak />
    </button>
</div>
