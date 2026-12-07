@blaze
@props([
    'variant' => 'default',
    'selectAll' => true,
    'selectAllAction' => null,
    'total' => null,
    'clearAction' => null,
])
@php
    $variantValue = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'inverted']);
    $showSelectAll = \Esoboy\Ui\Support\UiAttributes::resolveBool($selectAll);
    $resolvedSelectAllAction = is_string($selectAllAction) && trim($selectAllAction) !== '' ? trim($selectAllAction) : null;
    $resolvedClearAction = is_string($clearAction) && trim($clearAction) !== '' ? trim($clearAction) : null;
    $resolvedTotal = $total !== null && is_numeric($total) ? max(0, (int) $total) : null;

    $selectedPrefix = __('ui::ui.table_selected_prefix');
    $selectedSuffix = __('ui::ui.table_selected_suffix');
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-selection-bar',
        variant: $variantValue,
        defaultVariant: 'default',
        allowedVariants: ['default', 'inverted'],
    );
@endphp
<div
    data-slot="data-table-selection-anchor"
    x-show="selected.length > 0"
    x-transition.duration.180ms
    x-cloak
>
    <div
        role="region"
        aria-live="polite"
        {{ $attributes->merge($meta) }}
    >
        <div data-slot="data-table-selection-group">
            <div data-slot="data-table-selection-count">
                @if ($selectedPrefix !== '')
                    <span>{{ $selectedPrefix }}</span>
                @endif
                <span data-slot="data-table-selection-badge" x-text="selected.length"></span>
                @if ($selectedSuffix !== '')
                    <span>{{ $selectedSuffix }}</span>
                @endif
            </div>

            @if ($showSelectAll)
                <button
                    type="button"
                    data-slot="data-table-selection-btn"
                    data-selection-all
                    @if ($resolvedSelectAllAction !== null)
                        wire:click="{{ $resolvedSelectAllAction }}"
                        @if ($resolvedTotal !== null)
                            x-bind:disabled="selected.length >= {{ $resolvedTotal }}"
                        @endif
                    @else
                        x-on:click="selectPageSelection()"
                        x-bind:disabled="allPageSelected || pageRowKeys.length === 0"
                    @endif
                >{{ __('ui::ui.table_select_all') }}</button>
            @endif

            <button
                type="button"
                data-slot="data-table-selection-btn"
                data-selection-clear
                x-on:click="clearSelection()"
                @if ($resolvedClearAction !== null)
                    wire:click="{{ $resolvedClearAction }}"
                @endif
            >{{ __('ui::ui.table_clear_selection') }}</button>
        </div>

        @if ($hasSlot)
            <span data-slot="data-table-selection-divider" aria-hidden="true"></span>
            <div data-slot="data-table-selection-actions">
                {{ $slot }}
            </div>
        @endif
    </div>
</div>
