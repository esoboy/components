@blaze
@props([
    'size' => 'md',
    'value' => null,
    'searchable' => true,
    'remote' => false,
    'debounce' => 200,
    'clearable' => false,
    'placeholder' => null,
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
        slot: 'icon-select',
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
        'multiple' => false,
        'remote' => (bool) $remote,
        'debounce' => (int) $debounce,
        'searchable' => (bool) $searchable,
        'required' => $isRequired,
    ]);
    $placeholderJs = \Illuminate\Support\Js::from($placeholder ?? __('ui::ui.select_icon'));
    $hasInitialIcon = is_string($value) && \Esoboy\Ui\Support\Icons::exists($value);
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
    @isset($trigger)
        <div
            x-ref="trigger"
            data-slot="icon-select-trigger"
            data-custom-trigger
            @if ($fieldId) id="{{ $fieldId }}" @endif
            @if ($isDisabled) data-disabled aria-disabled="true" @endif
            @if ($isRequired) aria-required="true" @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
            aria-haspopup="listbox"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) togglePanel()"
            x-on:keydown="onTriggerKeydown($event)"
        >{{ $trigger }}</div>
    @else
        <div
            x-ref="trigger"
            role="button"
            tabindex="{{ $isDisabled ? '-1' : '0' }}"
            @if ($fieldId) id="{{ $fieldId }}" @endif
            @if ($isDisabled) data-disabled aria-disabled="true" @endif
            @if ($isRequired) aria-required="true" @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
            aria-haspopup="listbox"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) togglePanel()"
            x-on:keydown="onTriggerKeydown($event)"
            data-slot="icon-select-trigger"
        >
            <span
                x-ref="iconPreview"
                data-slot="icon-select-preview"
                @if ($hasInitialIcon) data-icon-value="{{ $value }}" @endif
                x-show="hasIconPreview"
                @if (! $hasInitialIcon) x-cloak @endif
            >@if ($hasInitialIcon)<x-ui::icon :name="$value" size="sm" />@endif</span>
            <span
                data-slot="icon-select-value"
                x-bind:data-placeholder="selectedValues().length === 0 ? '' : null"
                x-text="summary({{ $placeholderJs }})"
            >{{ $value ?: ($placeholder ?? __('ui::ui.select_icon')) }}</span>
            <span data-slot="select-actions">
                @if ($clearable)
                    <button type="button" data-slot="select-clear" x-show="selectedValues().length > 0" x-cloak x-on:click.stop="clear()" aria-label="{{ __('ui::ui.clear') }}"><x-ui::icon name="x" size="xs" /></button>
                @endif
                <x-ui::icon name="chevron-down" size="sm" />
            </span>
        </div>
    @endisset

    <div
        x-ref="panel"
        popover="auto"
        role="listbox"
        tabindex="-1"
        x-anchor.bottom-start.offset.6.fixed="$refs.trigger"
        x-on:toggle="onToggle($event)"
        x-on:keydown="onPanelKeydown($event)"
        data-slot="icon-select-content"
    >
        @if ($searchable)
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'role' => 'combobox',
                'keydown' => 'onSearchKeydown($event)',
            ])
        @endif
        <div x-ref="list" data-slot="icon-select-list" x-on:pointermove="onListPointerMove($event)">{{ $slot }}</div>
        <div data-slot="select-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    </div>
</div>
