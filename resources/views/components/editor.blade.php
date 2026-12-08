@blaze
@props([
    'value' => '',
    'inputType' => null,
    'outputType' => null,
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
@assets
    <link rel="stylesheet" href="{{ \Esoboy\Ui\Support\EditorAssets::url('editor.css') }}" data-navigate-once />
    <script src="{{ \Esoboy\Ui\Support\EditorAssets::url('editor.js') }}" defer data-navigate-once></script>
@endassets
@php
    $resolvedInputType = \Esoboy\Ui\Support\RichText::resolveInputType($inputType);
    $resolvedOutputType = \Esoboy\Ui\Support\RichText::resolveOutputType($outputType);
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
    $resolvedMaxHeight = $maxHeight === false
        ? 'none'
        : (is_string($maxHeight) && strtolower(trim($maxHeight)) === 'none'
            ? 'none'
            : $normalizeCssHeight($maxHeight));
    $resolvedMinHeight = $normalizeCssHeight($minHeight);
    $resolvedToolbarCollapsed = $toolbarCollapsed !== null
        ? (filter_var($toolbarCollapsed, FILTER_VALIDATE_BOOLEAN) ? 'true' : 'false')
        : null;
    $resolvedMaxLength = is_numeric($maxlength) && (int) $maxlength > 0 ? (int) $maxlength : null;

    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(
        attributes: $attributes,
        slot: 'editor',
        size: 'md',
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
            'data-upload-pasted' => $resolvedUploadPasted ? 'true' : 'false',
            'data-upload-remote-images' => $resolvedUploadRemote ? 'true' : 'false',
            'data-lang' => is_string($attributes->get('lang')) && $attributes->get('lang') !== '' ? $attributes->get('lang') : null,
            'data-aria-label' => is_string($attributes->get('aria-label')) && $attributes->get('aria-label') !== '' ? $attributes->get('aria-label') : null,
            'data-aria-labelledby' => is_string($attributes->get('aria-labelledby')) && $attributes->get('aria-labelledby') !== '' ? $attributes->get('aria-labelledby') : null,
            'data-aria-errormessage' => is_string($attributes->get('aria-errormessage')) && $attributes->get('aria-errormessage') !== '' ? $attributes->get('aria-errormessage') : null,
        ],
    );

    $fieldId = $split['id'];
    $isDisabled = $split['disabled'];
    $isInvalid = $split['invalid'];
    $isRequired = $split['required'];
    $describedBy = $split['describedBy'];
    $labelledBy = $attributes->get('aria-labelledby');
    $errorMessageId = $attributes->get('aria-errormessage');
    $explicitLang = $attributes->get('lang');
    $explicitAriaLabel = $attributes->get('aria-label');

    $attrKeys = array_keys($attributes->getAttributes());
    $hasUploadListener = false;
    $hasMediaListener = false;
    foreach ($attrKeys as $attrKey) {
        if (
            $attrKey === 'x-on:editor-upload'
            || str_starts_with($attrKey, 'x-on:editor-upload.')
            || $attrKey === '@editor-upload'
            || str_starts_with($attrKey, '@editor-upload.')
        ) {
            $hasUploadListener = true;
        }
        if (
            $attrKey === 'x-on:editor-media-select'
            || str_starts_with($attrKey, 'x-on:editor-media-select.')
            || $attrKey === '@editor-media-select'
            || str_starts_with($attrKey, '@editor-media-select.')
        ) {
            $hasMediaListener = true;
        }
    }

    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'editorId' => $fieldId,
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
    $editorAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => is_string($fieldId) && $fieldId !== '' ? $fieldId : null,
        'lang' => is_string($explicitLang) && $explicitLang !== '' ? $explicitLang : null,
        'input-type' => $resolvedInputType,
        'output-type' => $resolvedOutputType,
        'toolbar-preset' => $resolvedPreset,
        'toolbar-collapsed' => $resolvedToolbarCollapsed,
        'upload-pasted' => $resolvedUploadPasted ? 'true' : 'false',
        'upload-remote-images' => $resolvedUploadRemote ? 'true' : 'false',
        'initial-value' => (string) ($value ?? ''),
        'placeholder' => is_string($placeholder) && $placeholder !== '' ? $placeholder : null,
        'max-height' => is_string($resolvedMaxHeight) && $resolvedMaxHeight !== '' ? $resolvedMaxHeight : null,
        'min-height' => is_string($resolvedMinHeight) && $resolvedMinHeight !== '' ? $resolvedMinHeight : null,
        'maxlength' => $resolvedMaxLength,
        'aria-label' => is_string($explicitAriaLabel) && $explicitAriaLabel !== '' ? $explicitAriaLabel : null,
        'aria-labelledby' => is_string($labelledBy) && $labelledBy !== '' ? $labelledBy : null,
        'aria-describedby' => is_string($describedBy) && $describedBy !== '' ? $describedBy : null,
        'aria-errormessage' => is_string($errorMessageId) && $errorMessageId !== '' ? $errorMessageId : null,
        'aria-invalid' => $isInvalid ? 'true' : null,
        'disabled' => $isDisabled,
        'readonly' => $resolvedReadonly,
        'aria-required' => $isRequired ? 'true' : null,
    ]);
@endphp
<div
    x-data="uiEditor({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...$split['rootExcept'], 'lang', 'readonly', 'aria-label', 'aria-labelledby', 'aria-errormessage'])->merge($split['root']) }}
>
    <?php if (isset($toolbar)): ?>
        <div data-slot="editor-external-toolbar">{{ $toolbar }}</div>
    <?php endif; ?>

    <div data-slot="editor-host" wire:ignore>
        <esoboy-editor
            x-ref="editor"
            x-on:change.stop
            {{ $editorAttrs }}
        ></esoboy-editor>
    </div>

    {{ $slot }}
</div>
