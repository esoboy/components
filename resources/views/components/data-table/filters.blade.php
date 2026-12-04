@blaze
@props([
    'collapsible' => true,
    'defaultCollapsed' => true,
    'clearable' => false,
    'clearAction' => 'resetFilters',
    'activeCount' => null,
    'collapsedActiveCount' => null,
    'variant' => 'default',
])
@php
    $variantValue = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'surface']);
    $hasCollapsed = isset($collapsed) && $collapsed->isNotEmpty();
    $isCollapsible = $hasCollapsed && \Esoboy\Ui\Support\UiAttributes::resolveBool($collapsible);
    $startOpen = ! $isCollapsible || ! \Esoboy\Ui\Support\UiAttributes::resolveBool($defaultCollapsed);
    $isClearable = \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable);

    $resolvedActiveCount = $activeCount !== null ? max(0, (int) $activeCount) : null;
    $resolvedCollapsedCount = $collapsedActiveCount !== null ? max(0, (int) $collapsedActiveCount) : null;
    $clearDisabled = $resolvedActiveCount !== null && $resolvedActiveCount === 0;
    $hasExtraActions = isset($actions) && $actions->isNotEmpty();
    $hasControls = $isCollapsible || $isClearable || $hasExtraActions;
    $hasToolbar = isset($toolbar) && $toolbar->isNotEmpty();

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-filters',
        variant: $variantValue,
        defaultVariant: 'default',
        allowedVariants: ['default', 'surface'],
        extra: [
            'data-collapsible' => $isCollapsible ? true : null,
        ],
    );
@endphp
<div
    @if ($isCollapsible)
        x-data="uiDisclosure({ open: {{ $startOpen ? 'true' : 'false' }} })"
        x-bind:data-open="open ? '' : null"
        x-bind:data-closed="!open ? '' : null"
    @endif
    {{ $attributes->merge([
        ...$meta,
        'role' => 'search',
        'aria-label' => __('ui::ui.table_filters'),
    ]) }}
>
    <div data-slot="data-table-filters-bar">
        <div data-slot="data-table-filters-primary">
            <div data-slot="data-table-filters-fields">
                @isset($primary)
                    {{ $primary }}
                @else
                    {{ $slot }}
                @endisset
            </div>

            @if ($hasControls)
                <div data-slot="data-table-filters-controls">
                    @if ($isCollapsible)
                        <x-ui::button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-filter-toggle
                            x-on:click="toggle()"
                            x-bind:aria-expanded="String(open)"
                        >
                            <x-ui::icon name="list-filter" size="xs" />
                            <span x-show="!open" @if ($startOpen) x-cloak @endif>{{ __('ui::ui.table_filters_expand') }}</span>
                            <span x-show="open" @if (! $startOpen) x-cloak @endif>{{ __('ui::ui.table_filters_collapse') }}</span>
                            @if ($resolvedCollapsedCount !== null && $resolvedCollapsedCount > 0)
                                <span data-slot="data-table-filters-badge" x-show="!open" @if ($startOpen) x-cloak @endif>{{ $resolvedCollapsedCount }}</span>
                            @endif
                            <span data-slot="data-table-filters-chevron" aria-hidden="true">
                                <x-ui::icon name="chevron-down" size="xs" />
                            </span>
                        </x-ui::button>
                    @endif

                    @if ($isClearable)
                        @if (is_string($clearAction) && trim($clearAction) !== '')
                            <x-ui::button
                                type="button"
                                variant="ghost"
                                size="sm"
                                :disabled="$clearDisabled"
                                data-filter-clear
                                wire:click="{{ trim($clearAction) }}"
                            >
                                <x-ui::icon name="rotate-ccw" size="xs" />
                                <span>{{ __('ui::ui.table_clear_filters') }}</span>
                            </x-ui::button>
                        @else
                            <x-ui::button
                                type="button"
                                variant="ghost"
                                size="sm"
                                :disabled="$clearDisabled"
                                data-filter-clear
                                x-on:click="$dispatch('clear-filters')"
                            >
                                <x-ui::icon name="rotate-ccw" size="xs" />
                                <span>{{ __('ui::ui.table_clear_filters') }}</span>
                            </x-ui::button>
                        @endif
                    @endif

                    @isset($actions)
                        {{ $actions }}
                    @endisset
                </div>
            @endif
        </div>

        @if ($hasToolbar)
            <div data-slot="data-table-filters-toolbar">
                {{ $toolbar }}
            </div>
        @endif
    </div>

    @if ($hasCollapsed)
        @if ($isCollapsible)
            <div data-slot="data-table-filters-collapsed" x-show="open" x-collapse @if (! $startOpen) x-cloak @endif>
                <div data-slot="data-table-filters-panel">
                    <div data-slot="data-table-filters-grid">
                        {{ $collapsed }}
                    </div>
                </div>
            </div>
        @else
            <div data-slot="data-table-filters-collapsed" data-open>
                <div data-slot="data-table-filters-panel">
                    <div data-slot="data-table-filters-grid">
                        {{ $collapsed }}
                    </div>
                </div>
            </div>
        @endif
    @endif
</div>
