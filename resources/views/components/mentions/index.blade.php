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
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'mentions', size: $size);
    $fieldId = $split['id'];
    $describedBy = $split['describedBy'];
    $isInvalid = $split['invalid'];
    $isDisabled = $split['disabled'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'trigger' => (string) $trigger,
        'remote' => (bool) $remote,
        'debounce' => (int) $debounce,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
@endphp
<div
    x-data="uiMentions({{ $config }})"
    x-modelable="value"
    x-on:click.outside="close()"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <textarea
        x-ref="textarea"
        data-slot="textarea"
        data-size="{{ $split['root']['data-size'] }}"
        rows="{{ (int) $rows }}"
        x-model="value"
        x-on:input="onInput($event)"
        x-on:change.stop="onNativeChange()"
        x-on:keydown="onKeydown($event)"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($placeholder !== null) placeholder="{{ $placeholder }}" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        @if ($split['ariaLabel']) aria-label="{{ $split['ariaLabel'] }}" @endif
        @if ($split['ariaLabelledBy']) aria-labelledby="{{ $split['ariaLabelledBy'] }}" @endif
        @if ($isInvalid) data-invalid aria-invalid="true" @endif
        @if ($isDisabled) disabled @endif
        @if ($isRequired) required @endif
    >{{ $value ?? '' }}</textarea>

    <div
        x-ref="panel"
        wire:ignore.self
        popover="manual"
        role="listbox"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        data-anchor="textarea"
        x-on:pointermove="onListPointerMove($event)"
        data-slot="mentions-content"
    >
        {{ $slot }}
        <div data-slot="mentions-empty" x-show="visibleCount === 0" x-cloak>{{ $emptyText ?? __('ui::ui.empty.matches') }}</div>
    </div>
</div>
