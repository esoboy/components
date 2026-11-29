@blaze
@props([
    'size' => 'md',
    'value' => null,
    'mode' => 'single',
    'min' => null,
    'max' => null,
    'weekStartsOn' => 0,
    'clearable' => false,
    'placeholder' => null,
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
    $mode = in_array($mode, ['single', 'range', 'multiple'], true) ? $mode : 'single';
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'date-picker', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'mode' => $mode,
        'min' => $min,
        'max' => $max,
        'weekStartsOn' => (int) $weekStartsOn,
        'popover' => true,
        'required' => $isRequired,
    ]);
    $placeholderJs = \Illuminate\Support\Js::from($placeholder ?? __('ui::ui.select_date'));
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiCalendar({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    @isset($trigger)
        <div
            x-ref="trigger"
            data-slot="picker-trigger"
            data-custom-trigger
            @if ($fieldId) id="{{ $fieldId }}" @endif
            @if ($isDisabled) data-disabled aria-disabled="true" @endif
            @if ($isRequired) aria-required="true" @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
            aria-haspopup="dialog"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) toggle()"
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
            aria-haspopup="dialog"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) toggle()"
            x-on:keydown="onTriggerKeydown($event)"
            data-slot="picker-trigger"
        >
            <x-ui::icon name="calendar" size="sm" />
            <span data-slot="picker-value" x-bind:data-placeholder="selectedList().length === 0 ? '' : null" x-text="displayText({{ $placeholderJs }})">{{ $placeholder ?? __('ui::ui.select_date') }}</span>
            @if ($clearable)
                <button type="button" data-slot="select-clear" x-show="selectedList().length > 0" x-cloak x-on:click.stop="clear()" aria-label="{{ __('ui::ui.clear') }}"><x-ui::icon name="x" size="xs" /></button>
            @endif
        </div>
    @endisset

    <div
        x-ref="panel"
        popover="auto"
        x-anchor.bottom-start.offset.6.fixed="$refs.trigger"
        x-on:toggle="onToggle($event)"
        data-slot="picker-content"
    >
        <div data-slot="picker-body">
            @include('ui::partials.calendar-grid', ['weekStartsOn' => (int) $weekStartsOn])
        </div>
        @if ($slot->isNotEmpty())
            {{ $slot }}
        @endif
    </div>
</div>
