@blaze
@props([
    'size' => 'md',
    'status' => null,
    'value' => 0,
    'max' => 5,
    'clearable' => false,
    'readonly' => false,
])
@php
    $max = max(1, min(10, (int) $max));
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'rating',
        size: $size,
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::MEDIA,
        status: $status,
    );
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || ($attributes->has('required') && \Esoboy\Ui\Support\UiAttributes::resolveBool($attributes->get('required')));
    $config = \Illuminate\Support\Js::from([
        'value' => (int) ($value ?? 0),
        'max' => $max,
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
        'readonly' => \Esoboy\Ui\Support\UiAttributes::resolveBool($readonly),
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
    if ($isDisabled) {
        $meta['aria-disabled'] = 'true';
    }
    if (! $attributes->has('aria-label') && ! $attributes->has('aria-labelledby')) {
        $meta['aria-label'] = __('ui::ui.rating');
    }
    $starDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $isDisabled]);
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
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled'])->merge($meta) }}
>
    <?php for ($i = 1; $i <= $max; $i++): ?>
        <button
            type="button"
            tabindex="-1"
            data-slot="rating-star"
            {{ $starDisabledAttrs }}
            x-bind:data-filled="activeLevel() >= {{ $i }} ? '' : null"
            x-on:pointerenter="if (!readonly && !disabled) hovered = {{ $i }}"
            x-on:click="select({{ $i }})"
            aria-label="{{ __('ui::ui.rating_value', ['value' => $i, 'max' => $max]) }}"
        ><x-ui::icon name="star" :size="$meta['data-size']" /></button>
    <?php endfor; ?>
</div>
