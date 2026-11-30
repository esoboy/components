@blaze
<div
    role="group"
    aria-roledescription="{{ __('ui::ui.slide') }}"
    {{ $attributes->merge(['data-slot' => 'carousel-item']) }}
>
    {{ $slot }}
</div>
