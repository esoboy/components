@blaze
@props([
    'size' => 'md',
    'value' => [],
    'max' => null,
    'allowDuplicates' => false,
    'placeholder' => null,
])
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'tags-input', size: $size);
    $fieldId = $split['id'];
    $describedBy = $split['describedBy'];
    $isDisabled = $split['disabled'];
    $isInvalid = $split['invalid'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => is_array($value) ? array_values($value) : [],
        'max' => $max,
        'allowDuplicates' => \Esoboy\Ui\Support\UiAttributes::resolveBool($allowDuplicates),
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $removeAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $isDisabled]);
    $draftAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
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
    x-data="uiTagsInput({{ $config }})"
    x-modelable="value"
    x-on:click="if (!disabled) $refs.draft?.focus()"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <template x-for="(tag, idx) in (Array.isArray(value) ? value : [])" :key="tag + '-' + idx">
        <span data-slot="tags-input-tag">
            <span x-text="tag"></span>
            <button
                type="button"
                data-slot="tags-input-remove"
                {{ $removeAttrs }}
                x-on:click.stop="remove(idx)"
                aria-label="{{ __('ui::ui.remove') }}"
            ><x-ui::icon name="x" size="xs" /></button>
        </span>
    </template>
    <input
        x-ref="draft"
        type="text"
        {{ $draftAttrs }}
        x-model="draft"
        x-on:change.stop
        x-on:keydown="onKeydown($event)"
        x-on:blur="add()"
        placeholder="{{ $placeholder ?? __('ui::ui.add') }}"
        data-slot="tags-input-field"
    />
</div>
