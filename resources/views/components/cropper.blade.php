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
    $resolvedShape = $shape === 'circle' ? 'circle' : 'rect';
    $resolvedRatio = 0.0;
    if (is_string($aspectRatio) && preg_match('/^\s*(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)\s*$/', $aspectRatio, $matches) === 1) {
        $den = (float) $matches[2];
        $resolvedRatio = $den > 0 ? (float) $matches[1] / $den : 0.0;
    } else {
        $resolvedRatio = max(0.0, (float) $aspectRatio);
    }

    $field = \Esoboy\Ui\Support\FieldContext::resolve(
        id: $id,
        name: $name,
        errorKey: $errorKey,
        errorBag: $errorBag,
        invalid: $invalid !== null ? (bool) $invalid : null,
        disabled: (bool) $disabled,
        required: (bool) $required,
    );
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'cropper',
        size: 'md',
        field: $field,
        extra: [
            'data-shape' => $resolvedShape,
        ],
    );
    $isDisabled = ! empty($meta['data-disabled']);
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
        'constrain' => (bool) $constrain,
        'showGrid' => (bool) $showGrid,
        'disabled' => $isDisabled,
    ]);
    unset($meta['name'], $meta['required'], $meta['disabled']);
@endphp
<div
    x-data="uiCropper({{ $config }})"
    x-bind:data-interacting="interacting ? '' : null"
    x-bind:data-empty="empty ? '' : null"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled'])->merge($meta) }}
>
    <div
        x-ref="stage"
        data-slot="cropper-stage"
        wire:ignore
        aria-label="{{ __('ui::ui.crop') }}"
        x-on:pointerdown="onStagePointerDown($event)"
        x-on:pointermove="onStagePointerMove($event)"
        x-on:pointerup="onStagePointerUp($event)"
        x-on:pointercancel="onStagePointerUp($event)"
        x-on:wheel.prevent="onWheel($event)"
    >
        <canvas x-ref="canvas" data-slot="cropper-canvas"></canvas>

        <div
            data-slot="cropper-box"
            x-show="loaded"
            x-cloak
            x-bind:style="cropBoxStyle"
            tabindex="{{ $isDisabled ? '-1' : '0' }}"
            role="region"
            aria-label="{{ __('ui::ui.crop') }}"
            x-on:keydown="onKeydown($event)"
        >
            @if ($showGrid)
                <div data-slot="cropper-grid" aria-hidden="true"></div>
            @endif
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
            @if ($allowUpload)
                <x-ui::button variant="outline" size="xs" x-show="!loading" x-on:click.stop="openFilePicker()" :disabled="$isDisabled">
                    <x-ui::icon name="upload" size="xs" />
                    {{ __('ui::ui.upload_image') }}
                </x-ui::button>
            @endif
        </div>
    </div>

    @if ($allowUpload)
        <input
            x-ref="fileInput"
            data-slot="sr-only"
            type="file"
            accept="image/*"
            tabindex="-1"
            x-on:change="onFileChange($event)"
            @if ($isDisabled) disabled @endif
        />
    @endif

    @if ($showToolbar || isset($actions))
        <div data-slot="cropper-toolbar">
            @if ($showToolbar)
                @if ($allowUpload)
                    <div data-slot="cropper-controls">
                        <x-ui::button variant="outline" size="xs" x-on:click="openFilePicker()" x-bind:disabled="_isDisabled()">
                            <x-ui::icon name="upload" size="xs" />
                            {{ __('ui::ui.upload_image') }}
                        </x-ui::button>
                    </div>
                @endif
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
            @endif
            @isset($actions)
                <div data-slot="cropper-actions">{{ $actions }}</div>
            @endisset
        </div>
    @endif

    @if ($slot->isNotEmpty())
        {{ $slot }}
    @endif
</div>
