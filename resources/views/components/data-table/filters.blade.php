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
    $hasCollapsed = isset($collapsed) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($collapsed);
    $isCollapsible = $hasCollapsed && \Esoboy\Ui\Support\UiAttributes::resolveBool($collapsible);
    $startOpen = ! $isCollapsible || ! \Esoboy\Ui\Support\UiAttributes::resolveBool($defaultCollapsed);
    $isClearable = \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable);

    $resolvedActiveCount = $activeCount !== null ? max(0, (int) $activeCount) : null;
    $resolvedCollapsedCount = $collapsedActiveCount !== null ? max(0, (int) $collapsedActiveCount) : null;
    $clearDisabled = $resolvedActiveCount !== null && $resolvedActiveCount === 0;
    $hasExtraActions = isset($actions) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($actions);
    $hasControls = $isCollapsible || $isClearable || $hasExtraActions;
    $hasToolbar = isset($toolbar) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($toolbar);

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-filters',
        variant: $variantValue,
        defaultVariant: 'default',
        allowedVariants: ['default', 'surface'],
        extra: [
            'data-collapsible' => $isCollapsible ? true : null,
            'x-data' => $isCollapsible ? 'uiDisclosure({ open: '.($startOpen ? 'true' : 'false').' })' : null,
            'x-bind:data-open' => $isCollapsible ? "open ? '' : null" : null,
            'x-bind:data-closed' => $isCollapsible ? "!open ? '' : null" : null,
        ],
    );
    $expandCloakAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['x-cloak' => $startOpen ? '' : null]);
    $collapseCloakAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['x-cloak' => ! $startOpen ? '' : null]);
    $collapsedContainerAttrs = \Esoboy\Ui\Support\UiAttributes::bag(
        $isCollapsible
            ? [
                'data-slot' => 'data-table-filters-collapsed',
                'x-show' => 'open',
                'x-collapse' => '',
                'x-cloak' => ! $startOpen ? '' : null,
            ]
            : [
                'data-slot' => 'data-table-filters-collapsed',
                'data-open' => '',
            ],
    );
@endphp
<div
    {{ $attributes->merge([
        ...$meta,
        'role' => 'search',
        'aria-label' => __('ui::ui.table_filters'),
    ]) }}
>
    <div data-slot="data-table-filters-bar">
        <div data-slot="data-table-filters-primary">
            <div data-slot="data-table-filters-fields">
                {{ $primary ?? $slot }}
            </div>

            <?php if ($hasControls): ?>
                <div data-slot="data-table-filters-controls">
                    <?php if ($isCollapsible): ?>
                        <x-ui::button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-filter-toggle
                            x-on:click="toggle()"
                            x-bind:aria-expanded="String(open)"
                        >
                            <x-ui::icon name="list-filter" size="xs" />
                            <span x-show="!open" {{ $expandCloakAttrs }}>{{ __('ui::ui.table_filters_expand') }}</span>
                            <span x-show="open" {{ $collapseCloakAttrs }}>{{ __('ui::ui.table_filters_collapse') }}</span>
                            <?php if ($resolvedCollapsedCount !== null && $resolvedCollapsedCount > 0): ?>
                                <span data-slot="data-table-filters-badge" x-show="!open" {{ $expandCloakAttrs }}>{{ $resolvedCollapsedCount }}</span>
                            <?php endif; ?>
                            <span data-slot="data-table-filters-chevron" aria-hidden="true">
                                <x-ui::icon name="chevron-down" size="xs" />
                            </span>
                        </x-ui::button>
                    <?php endif; ?>

                    <?php if ($isClearable): ?>
                        <?php if (is_string($clearAction) && trim($clearAction) !== ''): ?>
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
                        <?php else: ?>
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
                        <?php endif; ?>
                    <?php endif; ?>

                    {{ $actions ?? '' }}
                </div>
            <?php endif; ?>
        </div>

        <?php if ($hasToolbar): ?>
            <div data-slot="data-table-filters-toolbar">
                {{ $toolbar }}
            </div>
        <?php endif; ?>
    </div>

    <?php if ($hasCollapsed): ?>
        <div {{ $collapsedContainerAttrs }}>
            <div data-slot="data-table-filters-panel">
                <div data-slot="data-table-filters-grid">
                    {{ $collapsed }}
                </div>
            </div>
        </div>
    <?php endif; ?>
</div>
