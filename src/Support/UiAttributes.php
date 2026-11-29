<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\View\ComponentAttributeBag;

final class UiAttributes
{
    /** @var list<string> Internal control attributes stripped before rendering HTML */
    public const array INTERNAL_CONTROL_ATTRS = ['invalid', 'error-key', 'error-bag'];

    /**
     * Build canonical data-* attributes for a component slot without emitting any `class`.
     *
     * @param  list<string>  $allowedVariants
     * @param  list<string>  $allowedSizes
     * @param  array<string, string|bool|null>  $extra
     * @return array<string, string|bool>
     */
    public static function slot(
        string $slot,
        ?string $variant = null,
        ?string $size = null,
        ?string $status = null,
        bool $disabled = false,
        bool $invalid = false,
        ?string $defaultVariant = null,
        array $allowedVariants = ComponentVariant::ALL,
        ?string $defaultSize = null,
        array $allowedSizes = ComponentSize::CONTROL,
        array $extra = [],
    ): array {
        $result = ['data-slot' => $slot];

        if ($variant !== null || $defaultVariant !== null) {
            $result['data-variant'] = ComponentVariant::resolve($variant, $defaultVariant ?? 'default', $allowedVariants);
        }

        if ($size !== null || $defaultSize !== null) {
            $result['data-size'] = ComponentSize::resolve($size, $defaultSize ?? 'md', $allowedSizes);
        }

        $resolvedStatus = ComponentStatus::resolve($status);
        if ($resolvedStatus !== null) {
            $result['data-status'] = $resolvedStatus;
        }

        if ($disabled) {
            $result['data-disabled'] = true;
        }

        if ($invalid) {
            $result['data-invalid'] = true;
            $result['aria-invalid'] = 'true';
        }

        foreach ($extra as $key => $value) {
            if ($value !== null && $value !== false) {
                $result[$key] = $value;
            }
        }

        return $result;
    }

    /**
     * Build canonical data-* and Field-inherited attributes for a form control
     * with automatic Laravel $errors detection.
     *
     * @param  list<string>  $allowedSizes
     * @param  array<string, string|bool|null>  $extra
     * @return array<string, string|bool>
     */
    public static function control(
        ComponentAttributeBag $attributes,
        string $slot,
        ?string $size = null,
        string $defaultSize = 'md',
        array $allowedSizes = ComponentSize::CONTROL,
        ?string $status = null,
        ?bool $invalid = null,
        ?string $errorKey = null,
        ?string $errorBag = null,
        bool $disabled = false,
        ?FieldContext $field = null,
        ?string $fieldId = null,
        ?string $fieldName = null,
        ?bool $fieldInvalid = null,
        ?string $fieldDescribedBy = null,
        ?string $fieldErrorBag = null,
        bool $fieldDisabled = false,
        bool $fieldRequired = false,
        array $extra = [],
    ): array {
        if ($field !== null) {
            $echoedOwnId = $attributes->has('id') && $field->id === (string) $attributes->get('id');
            $echoedOwnName = $attributes->has('name') && $field->name === (string) $attributes->get('name');
            $inheritedFromField = ! $echoedOwnId && ! $echoedOwnName;

            if ($inheritedFromField) {
                $fieldId ??= $field->id;
                $fieldDescribedBy ??= $field->describedBy();
            }
            $fieldName ??= $field->name;
            $fieldInvalid ??= $field->invalid;
            $fieldErrorBag ??= $field->errorBag;
            $fieldDisabled = $fieldDisabled || $field->disabled;
            $fieldRequired = $fieldRequired || $field->required;
        }

        $attrInvalid = $attributes->has('invalid') ? filter_var($attributes->get('invalid'), FILTER_VALIDATE_BOOLEAN) : null;
        $attrErrorKey = $attributes->get('error-key');
        $attrErrorBag = $attributes->get('error-bag');
        $attrDisabled = $attributes->has('disabled') ? (bool) $attributes->get('disabled') : false;

        $explicitInvalid = $invalid ?? $attrInvalid;
        $resolvedBag = $errorBag ?? (is_string($attrErrorBag) && $attrErrorBag !== '' ? $attrErrorBag : null) ?? $fieldErrorBag ?? 'default';
        $resolvedKey = $errorKey
            ?? (is_string($attrErrorKey) && $attrErrorKey !== '' ? $attrErrorKey : null)
            ?? ($attributes->has('name') || FormControl::hasWireModel($attributes) ? null : ($field !== null ? $field->errorKey : $fieldName));
        $resolvedDisabled = $disabled || $attrDisabled || $fieldDisabled;

        $isInvalid = $explicitInvalid
            ?? (FieldError::isInvalid($attributes, null, $resolvedKey, $resolvedBag) ? true : ($fieldInvalid ?? false));

        $inherited = [];

        if (! $attributes->has('id') && $fieldId !== null && $fieldId !== '') {
            $inherited['id'] = $fieldId;
        }

        if (! $attributes->has('name') && ! FormControl::hasWireModel($attributes) && $fieldName !== null && $fieldName !== '') {
            $inherited['name'] = $fieldName;
        }

        if ($fieldDescribedBy !== null && $fieldDescribedBy !== '') {
            $existing = $attributes->get('aria-describedby');
            $inherited['aria-describedby'] = is_string($existing) && $existing !== ''
                ? trim($existing.' '.$fieldDescribedBy)
                : $fieldDescribedBy;
        }

        if (! $attributes->has('required') && $fieldRequired) {
            $inherited['required'] = true;
        }

        if (! $attributes->has('disabled') && $resolvedDisabled) {
            $inherited['disabled'] = true;
        }

        return self::slot(
            slot: $slot,
            size: $size,
            status: $status,
            disabled: $resolvedDisabled,
            invalid: $isInvalid,
            defaultSize: $defaultSize,
            allowedSizes: $allowedSizes,
            extra: [...$inherited, ...$extra],
        );
    }
}
