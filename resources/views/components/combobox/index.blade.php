@blaze
@props([
    'size' => 'md',
    'value' => null,
    'multiple' => false,
    'remote' => false,
    'debounce' => 200,
    'clearable' => false,
    'placeholder' => null,
    'displayValue' => null,
    'emptyText' => null,
])
@php
    $isMultiple = \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple);
    $isRemote = \Esoboy\Ui\Support\UiAttributes::resolveBool($remote);
    $isClearable = \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'combobox', size: $size);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => $isMultiple,
        'remote' => $isRemote,
        'debounce' => (int) $debounce,
        'searchable' => true,
        'disabled' => $split->disabled,
        'required' => $split->required,
        'displayValue' => $displayValue ?? '',
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.search');
    $controlDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => $split->disabled]);
    $buttonDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $split->disabled]);
    $searchInputAttrs = $split->controlBag([
        'disabled' => $split->disabled,
        'aria-disabled' => null,
        'data-disabled' => null,
    ]);
@endphp
<div
    x-data="uiSelect({{ $config }})"
    x-id="['ui-combobox-list']"
    x-modelable="value"
    {{ $split->rootBag($attributes) }}
>
    <div
        x-ref="trigger"
        data-slot="combobox-control"
        {{ $controlDisabledAttrs }}
        x-bind:data-open="open ? '' : null"
        x-on:click="if (!$el.hasAttribute('data-disabled')) { if (!open) openPanel(); $refs.search?.focus() }"
    >
        <span data-slot="search-icon" aria-hidden="true">
            <x-ui::icon name="search" size="sm" />
        </span>
        <div x-ref="chips" data-slot="combobox-chips">
            <?php if ($isMultiple): ?>
                <template x-for="val in visibleSelectedValues()" :key="String(val)">
                    <span data-slot="combobox-chip">
                        <span x-text="labelFor(val)"></span>
                        <button
                            type="button"
                            data-slot="combobox-chip-remove"
                            {{ $buttonDisabledAttrs }}
                            x-on:click.stop="removeSelected(val)"
                            aria-label="{{ __('ui::ui.remove') }}"
                        ><x-ui::icon name="x" size="xs" /></button>
                    </span>
                </template>
                <span
                    data-slot="combobox-chip-overflow"
                    x-show="hiddenSelectedCount > 0"
                    x-cloak
                    x-bind:title="overflowSummary({{ \Illuminate\Support\Js::from(__('ui::ui.list_separator')) }})"
                    x-text="'+' + hiddenSelectedCount"
                ></span>
            <?php endif; ?>
            <input
                x-ref="search"
                type="text"
                role="combobox"
                autocomplete="off"
                autocorrect="off"
                autocapitalize="off"
                spellcheck="false"
                enterkeyhint="search"
                {{ $searchInputAttrs }}
                x-model="query"
                x-bind:aria-expanded="String(open)"
                x-bind:aria-controls="$id('ui-combobox-list')"
                x-bind:data-has-value="!multiple && selectedValues().length > 0 && !query ? '' : null"
                x-bind:placeholder="comboboxPlaceholder({{ \Illuminate\Support\Js::from($placeholderText) }})"
                x-on:input="if (!open) openPanel()"
                x-on:change.stop
                x-on:keydown="onSearchKeydown($event)"
                data-slot="combobox-input"
            />
        </div>
        <span data-slot="select-actions">
            <button
                type="button"
                data-slot="search-clear"
                {{ $buttonDisabledAttrs }}
                x-show="Boolean(query)"
                x-cloak
                x-on:mousedown.prevent
                x-on:click.stop="clearQuery()"
                aria-label="{{ __('ui::ui.clear') }}"
            ><x-ui::icon name="x" size="xs" /></button>
            <?php if ($isClearable): ?>
                <button
                    type="button"
                    data-slot="select-clear"
                    {{ $buttonDisabledAttrs }}
                    x-show="!query && selectedValues().length > 0"
                    x-cloak
                    x-on:click.stop="clear()"
                    aria-label="{{ __('ui::ui.clear') }}"
                ><x-ui::icon name="x" size="xs" /></button>
            <?php endif; ?>
            <x-ui::icon name="chevrons-up-down" size="sm" />
        </span>
    </div>

    <div
        wire:ignore.self
        x-ref="panel"
        popover="auto"
        tabindex="-1"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="combobox-content"
    >
        <div
            x-ref="list"
            x-bind:id="$id('ui-combobox-list')"
            role="listbox"
            aria-multiselectable="{{ $isMultiple ? 'true' : 'false' }}"
            data-slot="combobox-list"
            x-on:pointermove="onListPointerMove($event)"
        >
            {{ $slot }}
            <div data-slot="select-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
        </div>
    </div>
</div>
