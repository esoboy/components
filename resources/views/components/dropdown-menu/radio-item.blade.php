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
    x-on:click="selectItem({{ $keepOpen ? 'true' : 'false' }})"
    {{ $attributes->merge([
        'data-slot' => 'menu-radio-item',
        'data-checked' => $checked ? true : null,
        'disabled' => $disabled ? true : null,
        'data-disabled' => $disabled ? true : null,
    ]) }}
><span data-slot="menu-indicator"><?php if ($checked): ?><x-ui::icon name="circle" size="xs" /><?php endif; ?></span>{{ $slot }}</button>
