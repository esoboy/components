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
        'remote' => \Esoboy\Ui\Support\UiAttributes::resolveBool($remote),
        'debounce' => (int) $debounce,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $textareaAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $fieldId ?: null,
        'placeholder' => $placeholder,
        'aria-describedby' => $describedBy ?: null,
        'aria-label' => $split['ariaLabel'] ?: null,
        'aria-labelledby' => $split['ariaLabelledBy'] ?: null,
        'data-invalid' => $isInvalid,
        'aria-invalid' => $isInvalid ? 'true' : null,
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
        {{ $textareaAttrs }}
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
