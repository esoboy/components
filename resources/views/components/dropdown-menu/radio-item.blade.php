@blaze(fold: true)
@props([
    'checked' => false,
    'disabled' => false,
    'keepOpen' => true,
])
<button
    type="button"
    role="menuitemradio"
    tabindex="-1"
    aria-checked="{{ $checked ? 'true' : 'false' }}"
    @if ($disabled) disabled data-disabled @endif
    x-on:click="selectItem({{ $keepOpen ? 'true' : 'false' }})"
    {{ $attributes->merge(['data-slot' => 'menu-radio-item', 'data-checked' => $checked ? true : null]) }}
><span data-slot="menu-indicator">@if ($checked)<x-ui::icon name="circle" size="xs" />@endif</span>{{ $slot }}</button>
