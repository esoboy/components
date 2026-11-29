@blaze
@props([
    'size' => 'md',
    'value' => '#2563eb',
    'presets' => ['#09090b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b', '#ffffff'],
    'clearable' => false,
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'color-picker', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiColorPicker({{ $config }})"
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
            <span data-slot="color-picker-swatch" x-bind:style="{ backgroundColor: value || 'transparent' }"></span>
            <span data-slot="picker-value" x-bind:data-placeholder="!value ? '' : null" x-text="value || '#000000'">{{ $value ?: '#000000' }}</span>
            @if ($clearable)
                <button type="button" data-slot="select-clear" x-show="Boolean(value)" x-cloak x-on:click.stop="clear()" aria-label="{{ __('ui::ui.clear') }}"><x-ui::icon name="x" size="xs" /></button>
            @endif
        </div>
    @endisset

    <div
        x-ref="panel"
        popover="auto"
        x-anchor.bottom-start.offset.6.fixed="$refs.trigger"
        x-on:toggle="onToggle($event)"
        data-slot="color-picker-content"
    >
        <div data-slot="color-picker-controls">
            <input type="color" data-slot="color-picker-native" x-bind:value="value || '#000000'" x-on:input="pick($event.target.value)" />
            <x-ui::input size="sm" x-model="value" placeholder="#2563eb" />
        </div>
        @if (is_array($presets) && count($presets) > 0)
            <div data-slot="color-picker-presets">
                @foreach ($presets as $swatch)
                    <button type="button" data-slot="color-picker-preset" style="background-color: {{ $swatch }}" x-on:click="pick('{{ $swatch }}')" aria-label="{{ $swatch }}"></button>
                @endforeach
            </div>
        @endif
    </div>
</div>
