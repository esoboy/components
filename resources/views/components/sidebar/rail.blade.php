@blaze
<button
    type="button"
    tabindex="-1"
    x-on:click="toggle()"
    aria-label="{{ __('ui::ui.toggle_sidebar') }}"
    {{ $attributes->merge(['data-slot' => 'sidebar-rail']) }}
></button>
