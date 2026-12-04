@blaze
<button
    type="button"
    x-on:click="toggleSidebar()"
    {{ $attributes->merge([
        'data-slot' => 'sidebar-rail',
        'tabindex' => '-1',
        'aria-label' => __('ui::ui.toggle_sidebar'),
    ]) }}
></button>
