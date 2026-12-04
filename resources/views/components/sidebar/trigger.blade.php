@blaze
<div
    x-on:click="toggleSidebar()"
    {{ $attributes->merge(['data-slot' => 'sidebar-trigger']) }}
>
    @if ($slot->isEmpty())
        <x-ui::button
            variant="ghost"
            size="icon-sm"
            x-bind:aria-expanded="String(isSidebarMobile() ? sidebarMobileOpen : sidebarOpen)"
            :aria-label="__('ui::ui.toggle_sidebar')"
        >
            <x-ui::icon name="panel-left" size="sm" />
        </x-ui::button>
    @else
        {{ $slot }}
    @endif
</div>
