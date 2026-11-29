@blaze
@props([
    'size' => 'md',
    'status' => null,
    'value' => 0,
    'max' => 5,
    'clearable' => false,
    'readonly' => false,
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
    $max = max(1, min(10, (int) $max));
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'rating', size: $size, allowedSizes: \Esoboy\Ui\Support\ComponentSize::MEDIA, status: $status, field: $field);
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => (int) ($value ?? 0),
        'max' => $max,
        'clearable' => (bool) $clearable,
        'readonly' => (bool) $readonly,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
        $meta['aria-required'] = 'true';
    }
@endphp
<div
    x-data="uiRating({{ $config }})"
    x-modelable="value"
    role="slider"
    tabindex="{{ $isDisabled ? '-1' : '0' }}"
    aria-valuemin="0"
    aria-valuemax="{{ $max }}"
    x-bind:aria-valuenow="value"
    x-on:keydown="onKeydown($event)"
    x-on:pointerleave="hovered = 0"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    @for ($i = 1; $i <= $max; $i++)
        <button
            type="button"
            tabindex="-1"
            data-slot="rating-star"
            @if ($isDisabled) disabled @endif
            x-bind:data-filled="activeLevel() >= {{ $i }} ? '' : null"
            x-on:pointerenter="if (!readonly && !disabled) hovered = {{ $i }}"
            x-on:click="select({{ $i }})"
            aria-label="{{ __('ui::ui.rating_value', ['value' => $i, 'max' => $max]) }}"
        ><x-ui::icon name="star" :size="$meta['data-size']" /></button>
    @endfor
</div>
