@blaze
<span {{ $attributes->merge(['data-slot' => 'breadcrumb-ellipsis', 'role' => 'presentation', 'aria-hidden' => 'true']) }}><x-ui::icon name="ellipsis" size="sm" /><span data-slot="sr-only">{{ __('ui::ui.more') }}</span></span>
