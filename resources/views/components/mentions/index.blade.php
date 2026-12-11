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
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'trigger' => (string) $trigger,
        'remote' => \Esoboy\Ui\Support\UiAttributes::resolveBool($remote),
        'debounce' => (int) $debounce,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $textareaAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $split->id,
        'placeholder' => $placeholder,
        'aria-describedby' => $split->describedBy,
        'aria-label' => $split->ariaLabel,
        'aria-labelledby' => $split->ariaLabelledBy,
        'data-invalid' => $split->invalid,
        'aria-invalid' => $split->invalid ? 'true' : null,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
@endphp
<div
    x-data="uiMentions({{ $config }})"
    x-modelable="value"
    x-on:click.outside="close()"
    {{ $split->rootBag($attributes) }}
>
    <textarea
        x-ref="textarea"
        data-slot="textarea"
        data-size="{{ $split->root['data-size'] }}"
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
