@blaze
@props([
    'size' => 'md',
    'value' => null,
    'min' => null,
    'max' => null,
    'weekStartsOn' => 0,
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
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'datetime-picker', size: $size, field: $field);
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'value' => $value,
        'mode' => 'single',
        'min' => $min,
        'max' => $max,
        'weekStartsOn' => (int) $weekStartsOn,
        'withTime' => true,
        'withSeconds' => $enableSeconds,
        'popover' => true,
        'required' => $isRequired,
    ]);
    $placeholderJs = \Illuminate\Support\Js::from($placeholder ?? __('ui::ui.select_datetime'));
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
            <x-ui::icon name="calendar-clock" size="sm" />
            <span data-slot="picker-value" x-bind:data-placeholder="selectedList().length === 0 ? '' : null" x-text="displayText({{ $placeholderJs }})">{{ $placeholder ?? __('ui::ui.select_datetime') }}</span>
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
                                x-bind:aria-selected="String(hour === '{{ $hh }}')"
                                x-bind:data-selected="hour === '{{ $hh }}' ? '' : null"
                                x-on:click="setTime('hour', {{ $h }})"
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
                                x-bind:aria-selected="String(minute === '{{ $mm }}')"
                                x-bind:data-selected="minute === '{{ $mm }}' ? '' : null"
                                x-on:click="setTime('minute', {{ $m }})"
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
                                    x-bind:aria-selected="String(second === '{{ $ss }}')"
                                    x-bind:data-selected="second === '{{ $ss }}' ? '' : null"
                                    x-on:click="setTime('second', {{ $s }})"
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
