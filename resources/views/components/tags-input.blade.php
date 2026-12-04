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
        'allowDuplicates' => (bool) $allowDuplicates,
        'disabled' => $isDisabled,
        'required' => $isRequired,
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
                @if ($isDisabled) disabled @endif
                x-on:click.stop="remove(idx)"
                aria-label="{{ __('ui::ui.remove') }}"
            ><x-ui::icon name="x" size="xs" /></button>
        </span>
    </template>
    <input
        x-ref="draft"
        type="text"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($isDisabled) disabled @endif
        @if ($isRequired) aria-required="true" @endif
        @if ($isInvalid) aria-invalid="true" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        @if ($split['ariaLabel']) aria-label="{{ $split['ariaLabel'] }}" @endif
        @if ($split['ariaLabelledBy']) aria-labelledby="{{ $split['ariaLabelledBy'] }}" @endif
        x-model="draft"
        x-on:change.stop
        x-on:keydown="onKeydown($event)"
        x-on:blur="add()"
        placeholder="{{ $placeholder ?? __('ui::ui.add') }}"
        data-slot="tags-input-field"
    />
</div>
