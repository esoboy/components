@blaze(fold: true)
@props([
    'checked' => false,
    'disabled' => false,
    'keepOpen' => true,
])
<button
    type="button"
    role="menuitemcheckbox"
    tabindex="-1"
    aria-checked="{{ $checked ? 'true' : 'false' }}"
    @if ($disabled) disabled data-disabled @endif
    x-on:click="selectItem({{ $keepOpen ? 'true' : 'false' }})"
    {{ $attributes->merge(['data-slot' => 'menu-checkbox-item', 'data-checked' => $checked ? true : null]) }}
><span data-slot="menu-indicator">@if ($checked)<x-ui::icon name="check" size="xs" />@endif</span>{{ $slot }}</button>
