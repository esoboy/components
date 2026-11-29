@blaze
@props([
    'size' => 'md',
    'value' => [],
    'max' => null,
    'allowDuplicates' => false,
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
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'tags-input', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => is_array($value) ? array_values($value) : [],
        'max' => $max,
        'allowDuplicates' => (bool) $allowDuplicates,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiTagsInput({{ $config }})"
    x-modelable="value"
    x-on:click="$refs.draft?.focus()"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    <template x-for="(tag, idx) in value" :key="tag + '-' + idx">
        <span data-slot="tags-input-tag">
            <span x-text="tag"></span>
            <button type="button" data-slot="tags-input-remove" x-on:click.stop="remove(idx)" aria-label="{{ __('ui::ui.remove') }}"><x-ui::icon name="x" size="xs" /></button>
        </span>
    </template>
    <input
        x-ref="draft"
        type="text"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($isDisabled) disabled @endif
        x-model="draft"
        x-on:keydown="onKeydown($event)"
        x-on:blur="add()"
        placeholder="{{ $placeholder ?? __('ui::ui.add') }}"
        data-slot="tags-input-field"
    />
</div>
