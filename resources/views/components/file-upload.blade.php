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
    $parseMaxBytes = static function (mixed $raw): ?int {
        if ($raw === null || $raw === '') {
            return null;
        }
        if (is_int($raw) || is_float($raw)) {
            return $raw > 0 ? (int) $raw : null;
        }
        if (! is_string($raw)) {
            return null;
        }
        $trimmed = trim($raw);
        if (ctype_digit($trimmed)) {
            return (int) $trimmed > 0 ? (int) $trimmed : null;
        }
        if (preg_match('/^(\d+(?:\.\d+)?)\s*(b|kb|k|mb|m|gb|g)$/i', $trimmed, $m) === 1) {
            $num = (float) $m[1];
            $unit = strtolower($m[2]);
            $factor = match ($unit) {
                'kb', 'k' => 1024,
                'mb', 'm' => 1048576,
                'gb', 'g' => 1073741824,
                default => 1,
            };

            return $num > 0 ? (int) round($num * $factor) : null;
        }

        return null;
    };

    $formatBytes = static function (int $bytes): string {
        if ($bytes >= 1073741824) {
            return rtrim(rtrim(number_format($bytes / 1073741824, 1), '0'), '.').' GB';
        }
        if ($bytes >= 1048576) {
            return rtrim(rtrim(number_format($bytes / 1048576, 1), '0'), '.').' MB';
        }
        if ($bytes >= 1024) {
            return rtrim(rtrim(number_format($bytes / 1024, 1), '0'), '.').' KB';
        }

        return $bytes.' B';
    };

    $resolvedMaxSize = $parseMaxBytes($maxSize);
    $resolvedMaxFiles = is_numeric($maxFiles) && (int) $maxFiles > 0 ? (int) $maxFiles : null;
    $resolvedAccept = is_string($accept) && trim($accept) !== '' ? trim($accept) : null;
    $isMultiple = (bool) $multiple;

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
        slot: 'file-upload',
        size: $size,
        field: $field,
    );
    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : null;
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : null;
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);

    $wireModelBag = \Esoboy\Ui\Support\FormControl::wireModelBag($attributes);

    $resolvedLabel = $label ?? __('ui::ui.upload_dropzone');
    $autoHintParts = [];
    if ($resolvedAccept !== null) {
        $autoHintParts[] = $resolvedAccept;
    }
    if ($resolvedMaxSize !== null) {
        $autoHintParts[] = '≤ '.$formatBytes($resolvedMaxSize);
    }
    if ($isMultiple && $resolvedMaxFiles !== null) {
        $autoHintParts[] = '≤ '.$resolvedMaxFiles;
    }
    $resolvedHint = $hint ?? ($autoHintParts !== [] ? implode(' · ', $autoHintParts) : __('ui::ui.upload_hint'));

    $config = \Illuminate\Support\Js::from([
        'multiple' => $isMultiple,
        'accept' => $resolvedAccept ?? '',
        'maxSize' => $resolvedMaxSize,
        'maxFiles' => $resolvedMaxFiles,
        'preview' => (bool) $preview,
        'disabled' => $isDisabled,
        'required' => $isRequired,
        'messages' => [
            'type' => __('ui::ui.upload_error_type', ['name' => ':name']),
            'size' => __('ui::ui.upload_error_size', ['max' => ':max', 'name' => ':name']),
            'maxFiles' => __('ui::ui.upload_error_max_files', ['max' => ':max']),
            'failed' => __('ui::ui.upload_error_failed'),
            'required' => __('ui::ui.required_value'),
        ],
    ]);

    unset($meta['name'], $meta['id'], $meta['required'], $meta['disabled'], $meta['aria-describedby']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiFileUpload({{ $config }})"
    x-bind:data-dragging="dragging ? '' : null"
    x-bind:data-uploading="uploading ? '' : null"
    x-bind:data-has-files="files.length > 0 ? '' : null"
    {{ $attributes->whereDoesntStartWith('wire:model')->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'id', 'required', 'disabled'])->merge($meta) }}
>
    <input
        x-ref="input"
        data-slot="sr-only"
        type="file"
        tabindex="-1"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($isMultiple) multiple @endif
        @if ($resolvedAccept !== null) accept="{{ $resolvedAccept }}" @endif
        @if ($isDisabled) disabled @endif
        x-on:change="onInputChange($event)"
        x-on:livewire-upload-start="onUploadStart()"
        x-on:livewire-upload-finish="onUploadFinish()"
        x-on:livewire-upload-error="onUploadError()"
        x-on:livewire-upload-cancel="onUploadCancel()"
        x-on:livewire-upload-progress="onUploadProgress($event.detail.progress)"
        {{ $wireModelBag }}
    />

    <div
        x-ref="dropzone"
        data-slot="file-upload-dropzone"
        role="button"
        tabindex="{{ $isDisabled ? '-1' : '0' }}"
        aria-label="{{ $resolvedLabel }}"
        @if ($isDisabled) aria-disabled="true" @endif
        @if ($isRequired) aria-required="true" @endif
        @if ($isInvalid) aria-invalid="true" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        x-on:click="openPicker()"
        x-on:keydown.enter.prevent="openPicker()"
        x-on:keydown.space.prevent="openPicker()"
        x-on:dragenter.prevent="onDragEnter($event)"
        x-on:dragover.prevent="onDragOver($event)"
        x-on:dragleave.prevent="onDragLeave($event)"
        x-on:drop.prevent="onDrop($event)"
    >
        @isset($trigger)
            {{ $trigger }}
        @else
            <span data-slot="file-upload-icon" aria-hidden="true">
                <x-ui::icon name="upload" size="md" />
            </span>
            <div data-slot="file-upload-copy">
                <div data-slot="file-upload-label">{{ $resolvedLabel }}</div>
                @if ($resolvedHint !== '')
                    <div data-slot="file-upload-hint">{{ $resolvedHint }}</div>
                @endif
            </div>
            <x-ui::button
                variant="outline"
                size="xs"
                tabindex="-1"
                :disabled="$isDisabled"
                x-on:click.stop="openPicker()"
            >
                {{ __('ui::ui.upload_select_files') }}
            </x-ui::button>
        @endisset
    </div>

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

    @if ($slot->isNotEmpty())
        <div data-slot="file-upload-existing">
            {{ $slot }}
        </div>
    @endif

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
                            <x-ui::icon name="music" size="sm" x-show="item.kind === 'audio'" />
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
                        :disabled="$isDisabled"
                        x-on:click.stop="remove(idx)"
                        :aria-label="__('ui::ui.remove')"
                    >
                        <x-ui::icon name="x" size="xs" />
                    </x-ui::button>
                </div>
            </div>
        </template>
        @if ($clearable)
            <div data-slot="file-upload-footer" x-show="files.length > 1" x-cloak>
                <x-ui::button variant="ghost" size="xs" :disabled="$isDisabled" x-on:click="clear()">
                    <x-ui::icon name="trash-2" size="xs" />
                    {{ __('ui::ui.upload_clear_all') }}
                </x-ui::button>
            </div>
        @endif
    </div>
</div>
