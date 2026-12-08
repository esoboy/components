@blaze
@props([
    'strokeColor' => null,
    'backgroundColor' => null,
    'lineWidth' => 2.5,
    'minWidth' => null,
    'maxWidth' => null,
    'velocityFilterWeight' => 0.7,
    'minDistance' => 2,
    'outputType' => 'image/png',
    'quality' => 0.92,
    'trim' => false,
    'trimPadding' => 16,
    'placeholder' => null,
    'showToolbar' => true,
])
@php
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'signature',
        size: 'md',
    );
    $isDisabled = $split['disabled'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'strokeColor' => is_string($strokeColor) && trim($strokeColor) !== '' ? trim($strokeColor) : null,
        'backgroundColor' => is_string($backgroundColor) && trim($backgroundColor) !== '' ? trim($backgroundColor) : null,
        'lineWidth' => (float) $lineWidth,
        'minWidth' => $minWidth !== null ? (float) $minWidth : null,
        'maxWidth' => $maxWidth !== null ? (float) $maxWidth : null,
        'velocityFilterWeight' => (float) $velocityFilterWeight,
        'minDistance' => (float) $minDistance,
        'outputType' => (string) $outputType,
        'quality' => (float) $quality,
        'trim' => (bool) $trim,
        'trimPadding' => (float) $trimPadding,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $padAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        ...($split['ariaLabelledBy']
            ? ['aria-labelledby' => $split['ariaLabelledBy']]
            : ['aria-label' => $split['ariaLabel'] ?? __('ui::ui.signature')]),
        'id' => $split['id'] ?: null,
        'aria-describedby' => $split['describedBy'] ?: null,
        'aria-invalid' => $split['invalid'] ? 'true' : null,
    ]);
@endphp
<div
    x-data="uiSignature({{ $config }})"
    {{ $attributes->except($split['rootExcept'])->merge($split['root']) }}
>
    <div
        data-slot="signature-pad"
        role="group"
        {{ $padAttrs }}
        tabindex="{{ $isDisabled ? '-1' : '0' }}"
        x-on:keydown="onKeydown($event)"
    >
        <canvas
            x-ref="canvas"
            wire:ignore
            data-slot="signature-canvas"
            role="img"
            aria-label="{{ __('ui::ui.signature') }}"
            x-on:pointerdown="startDraw($event)"
            x-on:pointermove="onDraw($event)"
            x-on:pointerup="endDraw($event)"
            x-on:pointercancel="endDraw($event)"
        ></canvas>
        <div data-slot="signature-placeholder" x-show="empty">
            {{ $placeholder ?? __('ui::ui.signature') }}
        </div>
    </div>

    <?php if ($showToolbar || isset($actions)): ?>
        <div data-slot="signature-toolbar">
            <?php if ($showToolbar): ?>
                <div data-slot="signature-controls">
                    <x-ui::button variant="ghost" size="xs" x-on:click="undo()" x-bind:disabled="!canUndo || _isDisabled()">
                        <x-ui::icon name="undo-2" size="xs" />
                        {{ __('ui::ui.undo') }}
                    </x-ui::button>
                    <x-ui::button variant="ghost" size="xs" x-on:click="redo()" x-bind:disabled="!canRedo || _isDisabled()">
                        <x-ui::icon name="redo-2" size="xs" />
                        {{ __('ui::ui.redo') }}
                    </x-ui::button>
                    <x-ui::button variant="outline" size="xs" x-on:click="clear()" x-bind:disabled="empty || _isDisabled()">
                        <x-ui::icon name="eraser" size="xs" />
                        {{ __('ui::ui.clear') }}
                    </x-ui::button>
                </div>
            <?php endif; ?>
            <?php if (isset($actions)): ?>
                <div data-slot="signature-actions">{{ $actions }}</div>
            <?php endif; ?>
        </div>
    <?php endif; ?>

    {{ $slot }}
</div>
