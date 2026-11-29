@blaze
<div
    x-on:click="toggle()"
    x-bind:aria-expanded="String(isMobile() ? mobileOpen : open)"
    {{ $attributes->merge(['data-slot' => 'sidebar-trigger']) }}
>
    @if ($slot->isEmpty())
        <x-ui::button variant="ghost" size="icon-sm" :aria-label="__('ui::ui.toggle_sidebar')">
            <x-ui::icon name="panel-left" size="sm" />
        </x-ui::button>
    @else
        {{ $slot }}
    @endif
</div>
