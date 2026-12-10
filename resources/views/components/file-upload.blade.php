@blaze
@props([
    'size' => 'md',
    'multiple' => false,
    'accept' => null,
    'maxSize' => null,
    'maxFiles' => null,
    'preview' => true,
    'clearable' => true,
    'label' => null,
    'hint' => null,
])
@php
    $resolvedMaxSize = \Esoboy\Ui\Support\FileSize::parseBytes($maxSize);
    $resolvedMaxFiles = is_numeric($maxFiles) && (int) $maxFiles > 0 ? (int) $maxFiles : null;
    $resolvedAccept = is_string($accept) && trim($accept) !== '' ? trim($accept) : null;
    $isMultiple = \Esoboy\Ui\Support\UiAttributes::resolveBool($multiple);
    $isPreview = \Esoboy\Ui\Support\UiAttributes::resolveBool($preview);
    $isClearable = \Esoboy\Ui\Support\UiAttributes::resolveBool($clearable);

    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'file-upload',
        size: $size,
        extra: [
            'data-accept' => $resolvedAccept,
            'data-max-size' => $resolvedMaxSize !== null ? (string) $resolvedMaxSize : null,
            'data-max-files' => $resolvedMaxFiles !== null ? (string) $resolvedMaxFiles : null,
        ],
    );

    $wireModelBag = \Esoboy\Ui\Support\FormControl::wireModelBag($attributes);

    $resolvedLabel = $label ?? __('ui::ui.upload_dropzone');
    $autoHintParts = array_filter([
        $resolvedAccept,
        $resolvedMaxSize !== null ? '≤ '.\Esoboy\Ui\Support\FileSize::format($resolvedMaxSize) : null,
        $isMultiple && $resolvedMaxFiles !== null ? '≤ '.$resolvedMaxFiles : null,
    ]);
    $resolvedHint = $hint ?? ($autoHintParts !== [] ? implode(' · ', $autoHintParts) : __('ui::ui.upload_hint'));

    $config = \Illuminate\Support\Js::from([
        'multiple' => $isMultiple,
        'accept' => $resolvedAccept ?? '',
        'maxSize' => $resolvedMaxSize,
        'maxFiles' => $resolvedMaxFiles,
        'preview' => $isPreview,
        'disabled' => $split->disabled,
        'required' => $split->required,
        'messages' => [
            'type' => __('ui::ui.upload_error_type', ['name' => ':name']),
            'size' => __('ui::ui.upload_error_size', ['max' => ':max', 'name' => ':name']),
            'maxFiles' => __('ui::ui.upload_error_max_files', ['max' => ':max']),
            'failed' => __('ui::ui.upload_error_failed'),
            'required' => __('ui::ui.required_value'),
        ],
    ]);

    $fileInputAttrs = $wireModelBag->merge([
        'id' => $split->id,
        'multiple' => $isMultiple ? true : null,
        'accept' => $resolvedAccept,
        'disabled' => $split->disabled ? true : null,
        'aria-describedby' => $split->describedBy,
        'aria-invalid' => $split->invalid ? 'true' : null,
    ]);
    $disabledDataAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => $split->disabled]);
    $dropzoneAttrs = $split->controlBag([
        'id' => null,
        'aria-label' => $split->ariaLabelledBy ? null : ($split->ariaLabel ?? $resolvedLabel),
    ]);
    $hasCustomTrigger = isset($trigger) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($trigger);
@endphp
<div
    x-data="uiFileUpload({{ $config }})"
    x-bind:data-dragging="dragging ? '' : null"
    x-bind:data-uploading="uploading ? '' : null"
    x-bind:data-has-files="files.length > 0 ? '' : null"
    {{ $split->rootBag($attributes->whereDoesntStartWith('wire:model')) }}
>
    <input
        x-ref="input"
        data-slot="sr-only"
        type="file"
        tabindex="-1"
        x-on:change="onInputChange($event)"
        x-on:livewire-upload-start="onUploadStart()"
        x-on:livewire-upload-finish="onUploadFinish()"
        x-on:livewire-upload-error="onUploadError()"
        x-on:livewire-upload-cancel="onUploadCancel()"
        x-on:livewire-upload-progress="onUploadProgress($event.detail.progress)"
        {{ $fileInputAttrs }}
    />

    <?php if ($hasCustomTrigger): ?>
        <div
            x-ref="dropzone"
            data-slot="file-upload-dropzone"
            data-custom-trigger
            {{ $dropzoneAttrs }}
            x-on:click="openPicker()"
            x-on:dragenter.prevent="onDragEnter($event)"
            x-on:dragover.prevent="onDragOver($event)"
            x-on:dragleave.prevent="onDragLeave($event)"
            x-on:drop.prevent="onDrop($event)"
        >
            {{ $trigger }}
        </div>
    <?php else: ?>
        <div
            x-ref="dropzone"
            data-slot="file-upload-dropzone"
            role="button"
            tabindex="{{ $split->disabled ? '-1' : '0' }}"
            {{ $dropzoneAttrs }}
            x-on:click="openPicker()"
            x-on:keydown.enter.prevent="openPicker()"
            x-on:keydown.space.prevent="openPicker()"
            x-on:dragenter.prevent="onDragEnter($event)"
            x-on:dragover.prevent="onDragOver($event)"
            x-on:dragleave.prevent="onDragLeave($event)"
            x-on:drop.prevent="onDrop($event)"
        >
            <span data-slot="file-upload-icon" aria-hidden="true">
                <x-ui::icon name="upload" size="md" />
            </span>
            <div data-slot="file-upload-copy">
                <div data-slot="file-upload-label">{{ $resolvedLabel }}</div>
                <?php if ($resolvedHint !== ''): ?>
                    <div data-slot="file-upload-hint">{{ $resolvedHint }}</div>
                <?php endif; ?>
            </div>
            <span
                data-slot="button"
                data-variant="outline"
                data-size="xs"
                {{ $disabledDataAttrs }}
                aria-hidden="true"
            >
                {{ __('ui::ui.upload_select_files') }}
            </span>
        </div>
    <?php endif; ?>

    <div data-slot="file-upload-progress" x-show="uploading" x-cloak>
        <div data-slot="file-upload-progress-meta">
            <span>{{ __('ui::ui.upload_uploading') }}</span>
            <span x-text="`${progress}%`"></span>
        </div>
        <div
            data-slot="progress"
            data-size="sm"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            x-bind:aria-valuenow="progress"
        >
            <div data-slot="progress-track">
                <div data-slot="progress-indicator" x-bind:style="`transform: translateX(-${100 - progress}%)`"></div>
            </div>
        </div>
    </div>

    <div data-slot="file-upload-error" role="alert" x-show="Boolean(errorMessage)" x-cloak>
        <x-ui::icon name="triangle-alert" size="xs" />
        <span x-text="errorMessage"></span>
    </div>

    <?php if (\Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot)): ?>
        <div data-slot="file-upload-existing">
            {{ $slot }}
        </div>
    <?php endif; ?>

    <div data-slot="file-upload-list" x-show="files.length > 0" x-cloak>
        <template x-for="(item, idx) in files" :key="item.id">
            <div data-slot="attachment">
                <div data-slot="attachment-thumb">
                    <template x-if="item.previewUrl">
                        <img x-bind:src="item.previewUrl" x-bind:alt="item.name" />
                    </template>
                    <template x-if="!item.previewUrl">
                        <span data-slot="file-upload-file-icon" aria-hidden="true">
                            <x-ui::icon name="image" size="sm" x-show="item.kind === 'image'" />
                            <x-ui::icon name="film" size="sm" x-show="item.kind === 'video'" />
                            <x-ui::icon name="file-music" size="sm" x-show="item.kind === 'audio'" />
                            <x-ui::icon name="file-text" size="sm" x-show="item.kind === 'pdf'" />
                            <x-ui::icon name="paperclip" size="sm" x-show="item.kind === 'file'" />
                        </span>
                    </template>
                </div>
                <div data-slot="attachment-body">
                    <div data-slot="attachment-name" x-text="item.name"></div>
                    <div data-slot="attachment-meta" x-text="item.meta"></div>
                </div>
                <div data-slot="attachment-actions">
                    <x-ui::button
                        variant="ghost"
                        size="icon-xs"
                        :disabled="$split->disabled"
                        x-on:click.stop="remove(idx)"
                        :aria-label="__('ui::ui.remove')"
                    >
                        <x-ui::icon name="x" size="xs" />
                    </x-ui::button>
                </div>
            </div>
        </template>
        <?php if ($isClearable): ?>
            <div data-slot="file-upload-footer" x-show="files.length > 1" x-cloak>
                <x-ui::button variant="ghost" size="xs" :disabled="$split->disabled" x-on:click="clear()">
                    <x-ui::icon name="trash" size="xs" />
                    {{ __('ui::ui.upload_clear_all') }}
                </x-ui::button>
            </div>
        <?php endif; ?>
    </div>
</div>
