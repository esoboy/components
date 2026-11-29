@blaze
@props([
    'placeholder' => null,
])
@include('ui::partials.search-box', [
    'variant' => 'embedded',
    'size' => 'md',
    'role' => 'combobox',
    'inputSlot' => 'command-input',
    'placeholder' => $placeholder ?? __('ui::ui.search'),
    'keydown' => 'onSearchKeydown($event)',
    'extraInputAttrs' => $attributes,
])
