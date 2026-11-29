@blaze
@props([
    'size' => 'md',
    'value' => '',
    'withSeconds' => false,
    'hourStep' => 1,
    'minuteStep' => 1,
    'secondStep' => 1,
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
    $enableSeconds = (bool) $withSeconds;
    $hStep = max(1, min(12, (int) $hourStep));
    $mStep = max(1, min(30, (int) $minuteStep));
    $sStep = max(1, min(30, (int) $secondStep));
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'time-picker', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'withSeconds' => $enableSeconds,
        'required' => $isRequired,
    ]);
    $placeholderJs = \Illuminate\Support\Js::from($placeholder ?? __('ui::ui.select_time'));
    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiTimePicker({{ $config }})"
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
            aria-haspopup="dialog"
            x-bind:aria-expanded="String(open)"
            x-on:click="if (!$el.hasAttribute('data-disabled')) togglePanel()"
            x-on:keydown="onTriggerKeydown($event)"
            data-slot="picker-trigger"
        >
            <x-ui::icon name="clock" size="sm" />
            <span data-slot="picker-value" x-bind:data-placeholder="!value ? '' : null" x-text="value || {{ $placeholderJs }}">{{ $value ?: ($placeholder ?? __('ui::ui.select_time')) }}</span>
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
        x-on:keydown="onPanelKeydown($event)"
        data-slot="picker-content"
        data-time-only
    >
        <div data-slot="time-header" role="group" aria-label="{{ __('ui::ui.select_time') }}">
            <button type="button" data-slot="time-segment" x-on:click="focusUnit('hour')" aria-label="{{ __('ui::ui.hour') }}">
                <span data-slot="time-segment-value" x-text="hasValue ? hour : '--'">--</span>
                <span data-slot="time-segment-unit">{{ __('ui::ui.hour') }}</span>
            </button>
            <span data-slot="time-separator" aria-hidden="true">:</span>
            <button type="button" data-slot="time-segment" x-on:click="focusUnit('minute')" aria-label="{{ __('ui::ui.minute') }}">
                <span data-slot="time-segment-value" x-text="hasValue ? minute : '--'">--</span>
                <span data-slot="time-segment-unit">{{ __('ui::ui.minute') }}</span>
            </button>
            @if ($enableSeconds)
                <span data-slot="time-separator" aria-hidden="true">:</span>
                <button type="button" data-slot="time-segment" x-on:click="focusUnit('second')" aria-label="{{ __('ui::ui.second') }}">
                    <span data-slot="time-segment-value" x-text="hasValue ? second : '--'">--</span>
                    <span data-slot="time-segment-unit">{{ __('ui::ui.second') }}</span>
                </button>
            @endif
        </div>
        <div data-slot="picker-body">
            <div data-slot="time-columns">
                <div data-slot="time-column" data-unit="hour">
                    <div data-slot="time-column-label">{{ __('ui::ui.hour') }}</div>
                    <div x-ref="hourList" data-slot="time-column-list" role="listbox" aria-label="{{ __('ui::ui.hour') }}">
                        @for ($h = 0; $h < 24; $h += $hStep)
                            @php($hh = str_pad((string) $h, 2, '0', STR_PAD_LEFT))
                            <button
                                type="button"
                                role="option"
                                data-slot="time-option"
                                data-value="{{ $hh }}"
                                x-bind:aria-selected="String(hour === '{{ $hh }}' && hasValue)"
                                x-bind:data-selected="hour === '{{ $hh }}' && hasValue ? '' : null"
                                x-on:click="pick('hour', {{ $h }})"
                            >{{ $hh }}</button>
                        @endfor
                    </div>
                </div>
                <div data-slot="time-column" data-unit="minute">
                    <div data-slot="time-column-label">{{ __('ui::ui.minute') }}</div>
                    <div x-ref="minuteList" data-slot="time-column-list" role="listbox" aria-label="{{ __('ui::ui.minute') }}">
                        @for ($m = 0; $m < 60; $m += $mStep)
                            @php($mm = str_pad((string) $m, 2, '0', STR_PAD_LEFT))
                            <button
                                type="button"
                                role="option"
                                data-slot="time-option"
                                data-value="{{ $mm }}"
                                x-bind:aria-selected="String(minute === '{{ $mm }}' && hasValue)"
                                x-bind:data-selected="minute === '{{ $mm }}' && hasValue ? '' : null"
                                x-on:click="pick('minute', {{ $m }})"
                            >{{ $mm }}</button>
                        @endfor
                    </div>
                </div>
                @if ($enableSeconds)
                    <div data-slot="time-column" data-unit="second">
                        <div data-slot="time-column-label">{{ __('ui::ui.second') }}</div>
                        <div x-ref="secondList" data-slot="time-column-list" role="listbox" aria-label="{{ __('ui::ui.second') }}">
                            @for ($s = 0; $s < 60; $s += $sStep)
                                @php($ss = str_pad((string) $s, 2, '0', STR_PAD_LEFT))
                                <button
                                    type="button"
                                    role="option"
                                    data-slot="time-option"
                                    data-value="{{ $ss }}"
                                    x-bind:aria-selected="String(second === '{{ $ss }}' && hasValue)"
                                    x-bind:data-selected="second === '{{ $ss }}' && hasValue ? '' : null"
                                    x-on:click="pick('second', {{ $s }})"
                                >{{ $ss }}</button>
                            @endfor
                        </div>
                    </div>
                @endif
            </div>
        </div>
        @if ($slot->isNotEmpty())
            {{ $slot }}
        @endif
    </div>
</div>
