@blaze
@props([
    'size' => 'md',
    'value' => null,
    'presets' => ['#09090b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b', '#ffffff'],
    'clearable' => false,
])
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'color-picker', size: $size);
    $hasModel = \Esoboy\Ui\Support\FormControl::hasWireModel($attributes);
    $resolvedValue = $value !== null ? (string) $value : ($hasModel ? '' : '#2563eb');
    $safePresets = [];
    if (is_array($presets)) {
        foreach ($presets as $swatch) {
            if (! is_string($swatch)) {
                continue;
            }
            $trimmed = trim($swatch);
            if ($trimmed !== '' && preg_match('/^(#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla|oklch|oklab|color)\([0-9a-zA-Z.,%\s\/+-]+\)|var\(--[a-zA-Z0-9_-]+\)|[a-zA-Z]{3,24})$/', $trimmed) === 1) {
                $safePresets[] = $trimmed;
            }
        }
    }
    $config = \Illuminate\Support\Js::from([
        'value' => $resolvedValue,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
@endphp
<div
    x-data="uiColorPicker({{ $config }})"
    x-modelable="value"
    {{ $split->rootBag($attributes) }}
>
    @include('ui::partials.picker-trigger', [
        'trigger' => $trigger ?? null,
        'fieldId' => $split->id,
        'describedBy' => $split->describedBy,
        'ariaLabel' => $split->ariaLabel,
        'ariaLabelledBy' => $split->ariaLabelledBy,
        'isDisabled' => $split->disabled,
        'isRequired' => $split->required,
        'isInvalid' => $split->invalid,
        'haspopup' => 'dialog',
        'toggleExpr' => 'toggle()',
        'swatch' => true,
        'clearable' => \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable),
        'clearShowExpr' => 'Boolean(value)',
        'placeholderExpr' => '!value',
        'valueTextExpr' => "value || '#000000'",
        'initialText' => $resolvedValue !== '' ? $resolvedValue : '#000000',
    ])

    <div
        x-ref="panel"
        wire:ignore.self
        popover="auto"
        role="dialog"
        aria-label="{{ __('ui::ui.color_picker') }}"
        data-side="bottom"
        data-align="start"
        data-offset="6"
        x-on:toggle="onToggle($event)"
        x-on:keydown.escape.prevent="hide(true)"
        data-slot="color-picker-content"
    >
        <div data-slot="color-picker-controls">
            <input
                type="color"
                data-slot="color-picker-native"
                aria-label="{{ __('ui::ui.select_color') }}"
                x-bind:value="safeHex()"
                x-on:input="pick($event.target.value)"
                x-on:change.stop
            />
            <input
                type="text"
                data-slot="input"
                data-size="sm"
                x-model="value"
                x-on:change.stop="onTextChange()"
                placeholder="#2563eb"
                aria-label="{{ __('ui::ui.hex_color') }}"
            />
        </div>
        <?php if ($safePresets !== []): ?>
            <div data-slot="color-picker-presets">
                <?php foreach ($safePresets as $swatch): ?>
                    <button
                        type="button"
                        data-slot="color-picker-preset"
                        style="background-color: {{ $swatch }}"
                        x-on:click="pick({{ \Illuminate\Support\Js::from($swatch) }})"
                        aria-label="{{ $swatch }}"
                    ></button>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</div>
