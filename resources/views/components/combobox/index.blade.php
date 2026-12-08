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
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'combobox', size: $size);
    $fieldId = $split['id'];
    $describedBy = $split['describedBy'];
    $isDisabled = $split['disabled'];
    $isInvalid = $split['invalid'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => (bool) $multiple,
        'remote' => (bool) $remote,
        'debounce' => (int) $debounce,
        'searchable' => true,
        'disabled' => $isDisabled,
        'required' => $isRequired,
        'displayValue' => $displayValue ?? '',
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.search');
    $controlDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => $isDisabled]);
    $buttonDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $isDisabled]);
    $searchInputAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $fieldId ?: null,
        'disabled' => $isDisabled,
        'aria-required' => $isRequired ? 'true' : null,
        'aria-invalid' => $isInvalid ? 'true' : null,
        'aria-describedby' => $describedBy ?: null,
        'aria-label' => $split['ariaLabel'] ?: null,
        'aria-labelledby' => $split['ariaLabelledBy'] ?: null,
    ]);
@endphp
<div
    x-data="uiSelect({{ $config }})"
    x-id="['ui-combobox-list']"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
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
            <?php if ($multiple): ?>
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
                x-bind:placeholder="selectedValues().length === 0 ? {{ \Illuminate\Support\Js::from($placeholderText) }} : (multiple ? '' : summary({{ \Illuminate\Support\Js::from($placeholderText) }}))"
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
            <?php if ($clearable): ?>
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
            aria-multiselectable="{{ $multiple ? 'true' : 'false' }}"
            data-slot="combobox-list"
            x-on:pointermove="onListPointerMove($event)"
        >
            {{ $slot }}
            <div data-slot="select-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
        </div>
    </div>
</div>
