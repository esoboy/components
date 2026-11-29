@blaze
@props([
    'size' => 'md',
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
@endphp
<div data-slot="password-input" data-size="{{ $resolvedSize }}" x-data="uiPassword()">
    <x-ui::input
        type="password"
        :size="$size"
        x-bind:type="revealed ? 'text' : 'password'"
        {{ $attributes }}
    />
    <button
        type="button"
        data-slot="password-input-toggle"
        x-on:click="toggle()"
        x-bind:aria-pressed="String(revealed)"
        aria-label="{{ __('ui::ui.password_visibility') }}"
    >
        <x-ui::icon name="eye" size="sm" x-show="!revealed" />
        <x-ui::icon name="eye-off" size="sm" x-show="revealed" x-cloak />
    </button>
</div>
