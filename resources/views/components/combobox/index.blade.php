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
@aware([
    'id' => null,
    'name' => null,
    'errorKey' => null,
    'errorBag' => 'default',
    'invalid' => null,
    'disabled' => false,
    'required' => false,
])
@php
    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'combobox',
        size: $size,
        field: $field,
    );
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'multiple' => (bool) $multiple,
        'remote' => (bool) $remote,
        'debounce' => (int) $debounce,
        'searchable' => true,
        'required' => $isRequired,
        'displayValue' => $displayValue ?? '',
    ]);
    $placeholderText = $placeholder ?? __('ui::ui.search');
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiSelect({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    <div
        x-ref="trigger"
        data-slot="combobox-control"
        x-bind:data-open="open ? '' : null"
        x-on:click="if (!open) openPanel(); $refs.search?.focus()"
    >
        <span data-slot="search-icon" aria-hidden="true">
            <x-ui::icon name="search" size="sm" />
        </span>
        <div data-slot="combobox-chips">
            @if ($multiple)
                <template x-for="val in selectedValues()" :key="String(val)">
                    <span data-slot="combobox-chip">
                        <span x-text="labelFor(val)"></span>
                        <button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)" aria-label="{{ __('ui::ui.remove') }}"><x-ui::icon name="x" size="xs" /></button>
                    </span>
                </template>
            @endif
            <input
                x-ref="search"
                type="text"
                role="combobox"
                autocomplete="off"
                autocorrect="off"
                autocapitalize="off"
                spellcheck="false"
                enterkeyhint="search"
                @if ($fieldId) id="{{ $fieldId }}" @endif
                @if ($isDisabled) disabled @endif
                @if ($isRequired) aria-required="true" @endif
                @if ($isInvalid) aria-invalid="true" @endif
                @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
                x-model="query"
                x-bind:aria-expanded="String(open)"
                x-bind:data-has-value="!multiple && selectedValues().length > 0 && !query ? '' : null"
                x-bind:placeholder="selectedValues().length === 0 ? {{ \Illuminate\Support\Js::from($placeholderText) }} : (multiple ? '' : summary({{ \Illuminate\Support\Js::from($placeholderText) }}))"
                x-on:focus="onSearchFocus()"
                x-on:input="if (!open) openPanel()"
                x-on:keydown="onSearchKeydown($event)"
                data-slot="combobox-input"
            />
        </div>
        <span data-slot="select-actions">
            <button
                type="button"
                tabindex="-1"
                data-slot="search-clear"
                x-show="Boolean(query)"
                x-cloak
                x-on:mousedown.prevent
                x-on:click.stop="clearQuery()"
                aria-label="{{ __('ui::ui.clear') }}"
            ><x-ui::icon name="x" size="xs" /></button>
            @if ($clearable)
                <button
                    type="button"
                    data-slot="select-clear"
                    x-show="!query && selectedValues().length > 0"
                    x-cloak
                    x-on:click.stop="clear()"
                    aria-label="{{ __('ui::ui.clear') }}"
                ><x-ui::icon name="x" size="xs" /></button>
            @endif
            <x-ui::icon name="chevrons-up-down" size="sm" />
        </span>
    </div>

    <div
        x-ref="panel"
        popover="auto"
        role="listbox"
        tabindex="-1"
        aria-multiselectable="{{ $multiple ? 'true' : 'false' }}"
        x-anchor.bottom-start.offset.6.fixed="$refs.trigger"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="combobox-content"
    >
        <div x-ref="list" data-slot="combobox-list" x-on:pointermove="onListPointerMove($event)">
            {{ $slot }}
            <div data-slot="select-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
        </div>
    </div>
</div>
