@blaze
@props([
    'size' => 'md',
    'value' => '',
    'trigger' => '@',
    'remote' => false,
    'debounce' => 250,
    'rows' => 3,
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'mentions', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isInvalid = ! empty($meta['data-invalid']);
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'trigger' => (string) $trigger,
        'remote' => (bool) $remote,
        'debounce' => (int) $debounce,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
@endphp
<div
    x-data="uiMentions({{ $config }})"
    x-modelable="value"
    x-on:click.outside="close()"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    <textarea
        x-ref="textarea"
        data-slot="textarea"
        data-size="{{ $meta['data-size'] }}"
        rows="{{ (int) $rows }}"
        x-model="value"
        x-on:input="onInput($event)"
        x-on:keydown="onKeydown($event)"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($placeholder !== null) placeholder="{{ $placeholder }}" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        @if ($isInvalid) data-invalid aria-invalid="true" @endif
        @if ($isDisabled) disabled @endif
        @if ($isRequired) required @endif
    >{{ $value ?? '' }}</textarea>

    <div
        x-ref="panel"
        popover="manual"
        role="listbox"
        x-anchor.bottom-start.offset.6.fixed="$refs.textarea"
        data-slot="mentions-content"
    >
        {{ $slot }}
        <div data-slot="mentions-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    </div>
</div>
