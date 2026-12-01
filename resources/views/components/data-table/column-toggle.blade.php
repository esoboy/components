@blaze
@props([
    'label' => null,
    'size' => 'sm',
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'sm', \Esoboy\Ui\Support\ComponentSize::CONTROL);
@endphp
<div {{ $attributes->merge(['data-slot' => 'data-table-column-toggle']) }} x-show="orderedColumns.length > 0">
    <x-ui::popover>
        <x-ui::popover.trigger>
            <x-ui::button type="button" variant="outline" :size="$sizeValue">
                <x-ui::icon name="sliders-horizontal" size="xs" />
                <span>{{ $label ?? __('ui::ui.table_columns') }}</span>
            </x-ui::button>
        </x-ui::popover.trigger>
        <x-ui::popover.content align="end">
            <div data-slot="data-table-columns-menu">
                <template x-for="col in orderedColumns" :key="col.key">
                    <div
                        data-slot="data-table-column-item"
                        draggable="true"
                        x-bind:data-column-item="col.key"
                        x-bind:data-dragging="draggingColumn === col.key ? '' : null"
                        x-bind:data-drag-over="dragOverColumn === col.key ? dragOverSide : null"
                        x-bind:data-disabled="!col.hideable || isColumnToggleDisabled(col.key) ? '' : null"
                        x-on:dragstart="onColumnDragStart($event, col.key)"
                        x-on:dragover.prevent="onColumnDragOver($event, col.key)"
                        x-on:dragleave="onColumnDragLeave(col.key)"
                        x-on:drop.prevent="onColumnDrop($event, col.key)"
                        x-on:dragend="onColumnDragEnd()"
                    >
                        <button
                            type="button"
                            data-slot="data-table-column-handle"
                            aria-label="{{ __('ui::ui.table_drag_column') }}"
                            x-on:keydown="onColumnHandleKeydown($event, col.key)"
                        >
                            <x-ui::icon name="grip-vertical" size="xs" />
                        </button>
                        <label data-slot="data-table-column-label">
                            <input
                                type="checkbox"
                                data-slot="checkbox"
                                data-size="sm"
                                x-bind:checked="isColumnVisible(col.key)"
                                x-bind:disabled="!col.hideable || isColumnToggleDisabled(col.key)"
                                x-on:change.stop="toggleColumn(col.key)"
                            />
                            <span x-text="col.label"></span>
                        </label>
                    </div>
                </template>
                <x-ui::separator />
                <x-ui::button type="button" variant="ghost" size="xs" x-on:click="resetColumns()">
                    {{ __('ui::ui.table_reset_layout') }}
                </x-ui::button>
            </div>
        </x-ui::popover.content>
    </x-ui::popover>
</div>
