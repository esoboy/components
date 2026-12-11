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
    $config = \Illuminate\Support\Js::from([
        'value' => is_array($value) ? array_values($value) : [],
        'max' => $max,
        'allowDuplicates' => \Esoboy\Ui\Support\UiAttributes::resolveBool($allowDuplicates),
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $removeAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $split->disabled]);
    $draftAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $split->id,
        'disabled' => $split->disabled,
        'aria-required' => $split->required ? 'true' : null,
        'aria-invalid' => $split->invalid ? 'true' : null,
        'aria-describedby' => $split->describedBy,
        'aria-label' => $split->ariaLabel,
        'aria-labelledby' => $split->ariaLabelledBy,
    ]);
@endphp
<div
    x-data="uiTagsInput({{ $config }})"
    x-modelable="value"
    x-on:click="if (!disabled) $refs.draft?.focus()"
    {{ $split->rootBag($attributes) }}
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
