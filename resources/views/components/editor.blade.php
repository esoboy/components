@blaze
@props([
    'value' => '',
    'inputType' => 'auto',
    'outputType' => 'html',
    'toolbarPreset' => 'full',
    'uploadPasted' => true,
    'uploadRemoteImages' => false,
    'uploadEvent' => null,
    'mediaSelectEvent' => null,
    'resolvedEvent' => 'editor-media-resolved',
    'rejectedEvent' => 'editor-media-rejected',
    'readonly' => false,
    'placeholder' => null,
    'maxHeight' => null,
    'minHeight' => null,
    'toolbarCollapsed' => null,
    'maxlength' => null,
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
@assets
    <link rel="stylesheet" href="{{ \Esoboy\Ui\Support\EditorAssets::url('editor.css') }}" data-navigate-once />
    <script src="{{ \Esoboy\Ui\Support\EditorAssets::url('editor.js') }}" defer data-navigate-once></script>
@endassets
@php
    $resolvedInputType = in_array($inputType, ['auto', 'html', 'markdown'], true) ? $inputType : 'auto';
    $resolvedOutputType = in_array($outputType, ['html', 'markdown'], true) ? $outputType : 'html';
    $resolvedPreset = in_array($toolbarPreset, ['full', 'basic'], true) ? $toolbarPreset : 'full';
    $resolvedUploadPasted = filter_var($uploadPasted, FILTER_VALIDATE_BOOLEAN);
    $resolvedUploadRemote = filter_var($uploadRemoteImages, FILTER_VALIDATE_BOOLEAN);
    $resolvedReadonly = (bool) $readonly || $attributes->has('readonly');
    $normalizeCssHeight = static function (mixed $raw): ?string {
        if (is_int($raw) || is_float($raw)) {
            return $raw > 0 ? $raw.'px' : null;
        }
        if (! is_string($raw)) {
            return null;
        }
        $trimmed = trim($raw);
        if ($trimmed === '' || strtolower($trimmed) === 'none') {
            return null;
        }

        return ctype_digit($trimmed) ? $trimmed.'px' : $trimmed;
    };
    $resolvedMaxHeight = $normalizeCssHeight($maxHeight ?? $attributes->get('max-height'));
    $resolvedMinHeight = $normalizeCssHeight($minHeight ?? $attributes->get('min-height'));
    $rawToolbarCollapsed = $toolbarCollapsed ?? $attributes->get('toolbar-collapsed');
    $resolvedToolbarCollapsed = $rawToolbarCollapsed !== null
        ? (filter_var($rawToolbarCollapsed, FILTER_VALIDATE_BOOLEAN) ? 'true' : 'false')
        : null;
    $rawMaxLength = $maxlength ?? $attributes->get('maxlength');
    $resolvedMaxLength = is_numeric($rawMaxLength) && (int) $rawMaxLength > 0 ? (int) $rawMaxLength : null;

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
        slot: 'editor',
        size: 'md',
        field: $field,
        extra: [
            'data-readonly' => $resolvedReadonly ? true : null,
            'data-input-type' => $resolvedInputType,
            'data-output-type' => $resolvedOutputType,
            'data-toolbar-preset' => $resolvedPreset,
            'data-max-height' => $resolvedMaxHeight,
            'data-min-height' => $resolvedMinHeight,
            'data-placeholder' => is_string($placeholder) && $placeholder !== '' ? $placeholder : null,
            'data-toolbar-collapsed' => $resolvedToolbarCollapsed,
            'data-maxlength' => $resolvedMaxLength !== null ? (string) $resolvedMaxLength : null,
        ],
    );

    $fieldId = is_string($meta['id'] ?? null) ? $meta['id'] : ($attributes->get('id') ?? $field?->id);
    $isDisabled = ! empty($meta['data-disabled']);
    $isInvalid = ! empty($meta['data-invalid']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $describedBy = is_string($meta['aria-describedby'] ?? null) ? $meta['aria-describedby'] : $attributes->get('aria-describedby');
    $labelledBy = $attributes->get('aria-labelledby');
    $errorMessageId = $attributes->get('aria-errormessage');

    $explicitLang = $attributes->get('lang');
    $explicitAriaLabel = $attributes->get('aria-label');

    $attrKeys = array_keys($attributes->getAttributes());
    $hasUploadListener = false;
    $hasMediaListener = false;
    foreach ($attrKeys as $attrKey) {
        if (str_starts_with($attrKey, 'x-on:editor-upload') || str_starts_with($attrKey, '@editor-upload')) {
            $hasUploadListener = true;
        }
        if (str_starts_with($attrKey, 'x-on:editor-media-select') || str_starts_with($attrKey, '@editor-media-select')) {
            $hasMediaListener = true;
        }
    }

    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'editorId' => is_string($fieldId) ? $fieldId : null,
        'disabled' => $isDisabled,
        'readonly' => $resolvedReadonly,
        'required' => $isRequired,
        'requiredMessage' => __('ui::ui.required_value'),
        'uploadEvent' => is_string($uploadEvent) && $uploadEvent !== '' ? $uploadEvent : null,
        'mediaSelectEvent' => is_string($mediaSelectEvent) && $mediaSelectEvent !== '' ? $mediaSelectEvent : null,
        'resolvedEvent' => is_string($resolvedEvent) && $resolvedEvent !== '' ? $resolvedEvent : 'editor-media-resolved',
        'rejectedEvent' => is_string($rejectedEvent) && $rejectedEvent !== '' ? $rejectedEvent : 'editor-media-rejected',
        'hasUploadListener' => $hasUploadListener,
        'hasMediaListener' => $hasMediaListener,
    ]);

    $outerMeta = $meta;
    unset($outerMeta['id'], $outerMeta['name'], $outerMeta['required'], $outerMeta['disabled']);
    if ($isRequired) {
        $outerMeta['data-required'] = true;
    }
@endphp
<div
    x-data="uiEditor({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'id', 'name', 'lang', 'max-height', 'min-height', 'toolbar-collapsed', 'maxlength', 'required', 'disabled', 'readonly', 'aria-label', 'aria-labelledby', 'aria-errormessage'])->merge($outerMeta) }}
>
    @isset($toolbar)
        <div data-slot="editor-external-toolbar">{{ $toolbar }}</div>
    @endisset

    <div data-slot="editor-host" wire:ignore>
        <esoboy-editor
            x-ref="editor"
            @if (is_string($fieldId) && $fieldId !== '') id="{{ $fieldId }}" @endif
            @if (is_string($explicitLang) && $explicitLang !== '') lang="{{ $explicitLang }}" @endif
            input-type="{{ $resolvedInputType }}"
            output-type="{{ $resolvedOutputType }}"
            toolbar-preset="{{ $resolvedPreset }}"
            @if ($resolvedToolbarCollapsed !== null) toolbar-collapsed="{{ $resolvedToolbarCollapsed }}" @endif
            upload-pasted="{{ $resolvedUploadPasted ? 'true' : 'false' }}"
            upload-remote-images="{{ $resolvedUploadRemote ? 'true' : 'false' }}"
            initial-value="{{ (string) ($value ?? '') }}"
            @if (is_string($placeholder) && $placeholder !== '') placeholder="{{ $placeholder }}" @endif
            @if (is_string($resolvedMaxHeight) && $resolvedMaxHeight !== '') max-height="{{ $resolvedMaxHeight }}" @endif
            @if (is_string($resolvedMinHeight) && $resolvedMinHeight !== '') min-height="{{ $resolvedMinHeight }}" @endif
            @if ($resolvedMaxLength !== null) maxlength="{{ $resolvedMaxLength }}" @endif
            @if (is_string($explicitAriaLabel) && $explicitAriaLabel !== '') aria-label="{{ $explicitAriaLabel }}" @endif
            @if (is_string($labelledBy) && $labelledBy !== '') aria-labelledby="{{ $labelledBy }}" @endif
            @if (is_string($describedBy) && $describedBy !== '') aria-describedby="{{ $describedBy }}" @endif
            @if (is_string($errorMessageId) && $errorMessageId !== '') aria-errormessage="{{ $errorMessageId }}" @endif
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($isDisabled) disabled @endif
            @if ($resolvedReadonly) readonly @endif
            @if ($isRequired) aria-required="true" @endif
        ></esoboy-editor>
    </div>

    @if ($slot->isNotEmpty())
        {{ $slot }}
    @endif
</div>
