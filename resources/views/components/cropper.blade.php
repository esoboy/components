@blaze
@props([
    'src' => '',
    'aspectRatio' => 0,
    'shape' => 'rect',
    'outputType' => 'image/png',
    'quality' => 0.92,
    'outputWidth' => null,
    'outputHeight' => null,
    'maxOutputWidth' => null,
    'maxOutputHeight' => null,
    'backgroundColor' => null,
    'minCropSize' => 32,
    'maxScale' => 8,
    'constrain' => true,
    'showGrid' => true,
    'allowUpload' => true,
    'showToolbar' => true,
])
@assets
    <script type="module" src="{{ \Esoboy\Ui\Support\UiAssets::url('chunks/cropper.js') }}" data-navigate-once></script>
@endassets
@php
    $resolvedShape = $shape === 'circle' ? 'circle' : 'rect';
    if (is_string($aspectRatio) && preg_match('/^\s*(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)\s*$/', $aspectRatio, $matches) === 1) {
        $den = (float) $matches[2];
        $resolvedRatio = $den > 0 ? (float) $matches[1] / $den : 0.0;
    } else {
        $resolvedRatio = max(0.0, (float) $aspectRatio);
    }

    $isConstrain = \Esoboy\Ui\Support\UiAttributes::resolveBool($constrain);
    $isShowGrid = \Esoboy\Ui\Support\UiAttributes::resolveBool($showGrid);
    $isAllowUpload = \Esoboy\Ui\Support\UiAttributes::resolveBool($allowUpload);
    $isShowToolbar = \Esoboy\Ui\Support\UiAttributes::resolveBool($showToolbar);
    $hasActions = isset($actions) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($actions);

    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'cropper',
        size: 'md',
        extra: [
            'data-shape' => $resolvedShape,
            'data-src' => (string) $src !== '' ? (string) $src : null,
            'data-aspect-ratio' => (string) $resolvedRatio,
        ],
    );
    $config = \Illuminate\Support\Js::from([
        'src' => (string) $src,
        'aspectRatio' => $resolvedRatio,
        'shape' => $resolvedShape,
        'outputType' => (string) $outputType,
        'quality' => (float) $quality,
        'outputWidth' => $outputWidth !== null ? (int) $outputWidth : null,
        'outputHeight' => $outputHeight !== null ? (int) $outputHeight : null,
        'maxOutputWidth' => $maxOutputWidth !== null ? (int) $maxOutputWidth : null,
        'maxOutputHeight' => $maxOutputHeight !== null ? (int) $maxOutputHeight : null,
        'backgroundColor' => is_string($backgroundColor) && trim($backgroundColor) !== '' ? trim($backgroundColor) : null,
        'minCropSize' => (int) $minCropSize,
        'maxScale' => (float) $maxScale,
        'constrain' => $isConstrain,
        'showGrid' => $isShowGrid,
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $stageAriaAttrs = \Esoboy\Ui\Support\UiAttributes::bag(
        $split->ariaLabelledBy
            ? ['aria-labelledby' => $split->ariaLabelledBy]
            : ['aria-label' => $split->ariaLabel ?? __('ui::ui.crop')],
    );
    $cropBoxAttrs = $split->controlBag([
        'aria-label' => __('ui::ui.crop'),
        'aria-labelledby' => null,
        'aria-disabled' => null,
        'aria-required' => null,
        'data-disabled' => null,
    ]);
    $fileInputDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $split->disabled]);
@endphp
<div
    x-data="uiCropper({{ $config }})"
    x-bind:data-interacting="interacting ? '' : null"
    x-bind:data-empty="empty ? '' : null"
    {{ $split->rootBag($attributes) }}
>
    <div
        x-ref="stage"
        data-slot="cropper-stage"
        {{ $stageAriaAttrs }}
        x-on:pointerdown="onStagePointerDown($event)"
        x-on:pointermove="onStagePointerMove($event)"
        x-on:pointerup="onStagePointerUp($event)"
        x-on:pointercancel="onStagePointerUp($event)"
        x-on:wheel.prevent="onWheel($event)"
    >
        <canvas x-ref="canvas" wire:ignore data-slot="cropper-canvas"></canvas>

        <div
            data-slot="cropper-box"
            {{ $cropBoxAttrs }}
            x-show="loaded"
            x-cloak
            x-bind:style="cropBoxStyle"
            tabindex="{{ $split->disabled ? '-1' : '0' }}"
            role="region"
            x-on:keydown="onKeydown($event)"
        >
            <?php if ($isShowGrid): ?>
                <div data-slot="cropper-grid" aria-hidden="true"></div>
            <?php endif; ?>
            <span data-slot="cropper-handle" data-handle="nw" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="n" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="ne" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="e" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="se" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="s" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="sw" aria-hidden="true"></span>
            <span data-slot="cropper-handle" data-handle="w" aria-hidden="true"></span>
        </div>

        <div data-slot="cropper-empty" x-show="!loaded" x-cloak>
            <x-ui::icon name="image" size="lg" />
            <span x-show="!error && !loading">{{ __('ui::ui.crop_empty') }}</span>
            <span x-show="loading">{{ __('ui::ui.loading') }}</span>
            <span x-show="error">{{ __('ui::ui.crop_load_error') }}</span>
            <?php if ($isAllowUpload): ?>
                <x-ui::button variant="outline" size="xs" x-show="!loading" x-on:click.stop="openFilePicker()" :disabled="$split->disabled">
                    <x-ui::icon name="upload" size="xs" />
                    {{ __('ui::ui.upload_image') }}
                </x-ui::button>
            <?php endif; ?>
        </div>
    </div>

    <?php if ($isAllowUpload): ?>
        <input
            x-ref="fileInput"
            data-slot="sr-only"
            type="file"
            accept="image/*"
            tabindex="-1"
            x-on:change.stop="onFileChange($event)"
            {{ $fileInputDisabledAttrs }}
        />
    <?php endif; ?>

    <?php if ($isShowToolbar || $hasActions): ?>
        <div data-slot="cropper-toolbar">
            <?php if ($isShowToolbar): ?>
                <?php if ($isAllowUpload): ?>
                    <div data-slot="cropper-controls">
                        <x-ui::button variant="outline" size="xs" x-on:click="openFilePicker()" x-bind:disabled="_isDisabled()">
                            <x-ui::icon name="upload" size="xs" />
                            {{ __('ui::ui.upload_image') }}
                        </x-ui::button>
                    </div>
                <?php endif; ?>
                <div data-slot="cropper-controls">
                    <x-ui::button variant="outline" size="icon-xs" x-on:click="zoomOut()" x-bind:disabled="empty || _isDisabled()" :aria-label="__('ui::ui.zoom_out')">
                        <x-ui::icon name="zoom-out" size="xs" />
                    </x-ui::button>
                    <x-ui::button variant="outline" size="icon-xs" x-on:click="zoomIn()" x-bind:disabled="empty || _isDisabled()" :aria-label="__('ui::ui.zoom_in')">
                        <x-ui::icon name="zoom-in" size="xs" />
                    </x-ui::button>
                    <x-ui::button variant="outline" size="icon-xs" x-on:click="rotateLeft()" x-bind:disabled="empty || _isDisabled()" :aria-label="__('ui::ui.rotate_left')">
                        <x-ui::icon name="rotate-ccw" size="xs" />
                    </x-ui::button>
                    <x-ui::button variant="outline" size="icon-xs" x-on:click="rotateRight()" x-bind:disabled="empty || _isDisabled()" :aria-label="__('ui::ui.rotate_right')">
                        <x-ui::icon name="rotate-cw" size="xs" />
                    </x-ui::button>
                    <x-ui::button variant="outline" size="icon-xs" x-on:click="flipHorizontal()" x-bind:disabled="empty || _isDisabled()" :aria-label="__('ui::ui.flip_horizontal')">
                        <x-ui::icon name="triangles-centerline-dashed-vertical" size="xs" />
                    </x-ui::button>
                    <x-ui::button variant="outline" size="icon-xs" x-on:click="flipVertical()" x-bind:disabled="empty || _isDisabled()" :aria-label="__('ui::ui.flip_vertical')">
                        <x-ui::icon name="triangles-centerline-dashed-horizontal" size="xs" />
                    </x-ui::button>
                    <x-ui::button variant="ghost" size="xs" x-on:click="reset()" x-bind:disabled="empty || _isDisabled()">
                        {{ __('ui::ui.reset') }}
                    </x-ui::button>
                </div>
            <?php endif; ?>
            <?php if ($hasActions): ?>
                <div data-slot="cropper-actions">{{ $actions }}</div>
            <?php endif; ?>
        </div>
    <?php endif; ?>

    {{ $slot }}
</div>
