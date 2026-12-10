<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Support\Js;
use Illuminate\View\ComponentAttributeBag;

/**
 * Strongly typed configuration builder for `<x-ui::editor>`.
 * Extracts prop normalization, ARIA forwarding, and Alpine bridge payload construction
 * out of `editor.blade.php`.
 */
final readonly class EditorConfig
{
    public function __construct(
        public ControlAttributes $control,
        public ComponentAttributeBag $rootAttributes,
        public ComponentAttributeBag $elementAttributes,
        public Js $alpineConfig,
    ) {}

    public static function fromProps(
        ComponentAttributeBag $attributes,
        mixed $value = '',
        mixed $inputType = null,
        mixed $outputType = null,
        string $toolbarPreset = 'full',
        mixed $uploadPasted = true,
        mixed $uploadRemoteImages = false,
        ?string $uploadEvent = null,
        ?string $mediaSelectEvent = null,
        ?string $resolvedEvent = 'editor-media-resolved',
        ?string $rejectedEvent = 'editor-media-rejected',
        mixed $readonly = false,
        ?string $placeholder = null,
        mixed $maxHeight = null,
        mixed $minHeight = null,
        mixed $toolbarCollapsed = null,
        mixed $maxlength = null,
    ): self {
        $resolvedInputType = RichText::resolveInputType($inputType);
        $resolvedOutputType = RichText::resolveOutputType($outputType);
        $resolvedPreset = UiAttributes::enum($toolbarPreset, ['full', 'basic'], 'full');
        $resolvedUploadPasted = UiAttributes::resolveBool($uploadPasted);
        $resolvedUploadRemote = UiAttributes::resolveBool($uploadRemoteImages);
        $resolvedReadonly = UiAttributes::resolveBool($readonly) || $attributes->has('readonly');

        $resolvedMaxHeight = $maxHeight === false
            ? 'none'
            : (is_string($maxHeight) && strtolower(trim($maxHeight)) === 'none'
                ? 'none'
                : self::normalizeCssHeight($maxHeight));
        $resolvedMinHeight = self::normalizeCssHeight($minHeight);
        $resolvedToolbarCollapsed = $toolbarCollapsed !== null
            ? (UiAttributes::resolveBool($toolbarCollapsed) ? 'true' : 'false')
            : null;
        $resolvedMaxLength = is_numeric($maxlength) && (int) $maxlength > 0 ? (int) $maxlength : null;

        $explicitLang = self::nonEmptyString($attributes->get('lang'));
        $explicitAriaLabel = self::nonEmptyString($attributes->get('aria-label'));
        $labelledBy = self::nonEmptyString($attributes->get('aria-labelledby'));
        $errorMessageId = self::nonEmptyString($attributes->get('aria-errormessage'));
        $resolvedPlaceholder = self::nonEmptyString($placeholder);

        $split = UiAttributes::splitControl(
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
                'data-placeholder' => $resolvedPlaceholder,
                'data-toolbar-collapsed' => $resolvedToolbarCollapsed,
                'data-maxlength' => $resolvedMaxLength !== null ? (string) $resolvedMaxLength : null,
                'data-upload-pasted' => $resolvedUploadPasted ? 'true' : 'false',
                'data-upload-remote-images' => $resolvedUploadRemote ? 'true' : 'false',
                'data-lang' => $explicitLang,
                'data-aria-label' => $explicitAriaLabel,
                'data-aria-labelledby' => $labelledBy,
                'data-aria-errormessage' => $errorMessageId,
            ],
        );

        $hasUploadListener = self::hasEventListener($attributes, 'editor-upload');
        $hasMediaListener = self::hasEventListener($attributes, 'editor-media-select');

        $stringValue = is_scalar($value) || $value instanceof \Stringable ? (string) $value : '';

        $alpineConfig = Js::from([
            'value' => $stringValue,
            'editorId' => $split->id,
            'disabled' => $split->disabled,
            'readonly' => $resolvedReadonly,
            'required' => $split->required,
            'requiredMessage' => __('ui::ui.required_value'),
            'uploadEvent' => self::nonEmptyString($uploadEvent),
            'mediaSelectEvent' => self::nonEmptyString($mediaSelectEvent),
            'resolvedEvent' => self::nonEmptyString($resolvedEvent) ?? 'editor-media-resolved',
            'rejectedEvent' => self::nonEmptyString($rejectedEvent) ?? 'editor-media-rejected',
            'hasUploadListener' => $hasUploadListener,
            'hasMediaListener' => $hasMediaListener,
        ]);

        $elementAttributes = UiAttributes::bag([
            'id' => $split->id,
            'lang' => $explicitLang,
            'input-type' => $resolvedInputType,
            'output-type' => $resolvedOutputType,
            'toolbar-preset' => $resolvedPreset,
            'toolbar-collapsed' => $resolvedToolbarCollapsed,
            'upload-pasted' => $resolvedUploadPasted ? 'true' : 'false',
            'upload-remote-images' => $resolvedUploadRemote ? 'true' : 'false',
            'initial-value' => $stringValue,
            'placeholder' => $resolvedPlaceholder,
            'max-height' => $resolvedMaxHeight,
            'min-height' => $resolvedMinHeight,
            'maxlength' => $resolvedMaxLength,
            'aria-label' => $explicitAriaLabel,
            'aria-labelledby' => $labelledBy,
            'aria-describedby' => $split->describedBy,
            'aria-errormessage' => $errorMessageId,
            'aria-invalid' => $split->invalid ? 'true' : null,
            'disabled' => $split->disabled,
            'readonly' => $resolvedReadonly,
            'aria-required' => $split->required ? 'true' : null,
        ]);

        $rootAttributes = $split->rootBag($attributes, [
            'lang',
            'readonly',
            'aria-label',
            'aria-labelledby',
            'aria-errormessage',
        ]);

        return new self(
            control: $split,
            rootAttributes: $rootAttributes,
            elementAttributes: $elementAttributes,
            alpineConfig: $alpineConfig,
        );
    }

    public static function normalizeCssHeight(mixed $raw): ?string
    {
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
    }

    private static function nonEmptyString(mixed $value): ?string
    {
        return is_string($value) && $value !== '' ? $value : null;
    }

    private static function hasEventListener(ComponentAttributeBag $attributes, string $eventName): bool
    {
        foreach (array_keys($attributes->getAttributes()) as $attrKey) {
            if (
                $attrKey === 'x-on:'.$eventName
                || str_starts_with($attrKey, 'x-on:'.$eventName.'.')
                || $attrKey === '@'.$eventName
                || str_starts_with($attrKey, '@'.$eventName.'.')
            ) {
                return true;
            }
        }

        return false;
    }
}
