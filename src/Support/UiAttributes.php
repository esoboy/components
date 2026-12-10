<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Contracts\Support\Htmlable;
use Illuminate\View\ComponentAttributeBag;
use Stringable;

final class UiAttributes
{
    /** @var list<string> Internal control attributes stripped before rendering HTML */
    public const array INTERNAL_CONTROL_ATTRS = [
        'invalid',
        'error-key',
        'error-bag',
        'aria-describedby',
        'disabled',
        'required',
    ];

    /** @var list<string> Attributes moved from composite root containers to the inner focusable control */
    public const array COMPOSITE_ROOT_EXCEPT = [
        'invalid',
        'error-key',
        'error-bag',
        'name',
        'id',
        'required',
        'disabled',
        'aria-describedby',
        'aria-invalid',
        'aria-label',
        'aria-labelledby',
    ];

    /** @var list<string> Layout and lifecycle directives kept on outer wrapper containers */
    public const array WRAPPER_ATTRS = [
        'class',
        'style',
        'wire:key',
        'wire:ignore',
        'wire:ignore.self',
        'x-show',
        'x-cloak',
        'hidden',
        'x-transition',
    ];

    public static function resolveBool(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }

        if ($value === null) {
            return false;
        }

        if (is_string($value)) {
            $trimmed = strtolower(trim($value));

            return $trimmed === '' || ($trimmed !== 'false' && $trimmed !== '0');
        }

        return (bool) $value;
    }

    public static function resolveNullableBool(mixed $value): ?bool
    {
        if ($value === null) {
            return null;
        }

        return self::resolveBool($value);
    }

    /**
     * Constrain a string prop to an allowed closed set, falling back to `$default`.
     *
     * @param  list<string>  $allowed
     */
    public static function enum(mixed $value, array $allowed, string $default): string
    {
        return is_string($value) && in_array($value, $allowed, true) ? $value : $default;
    }

    /**
     * Compose a caller's `x-on:click` / `@click` expression with a component's built-in handler.
     */
    public static function composeClick(
        ComponentAttributeBag $attributes,
        string $handler,
        bool $guardDisabled = false,
    ): ComponentAttributeBag {
        $rawClick = $attributes->get('x-on:click');
        $callerClick = is_string($rawClick) ? trim($rawClick) : '';
        $rawShortClick = $attributes->get('@click');
        $callerShortClick = is_string($rawShortClick) ? trim($rawShortClick) : '';

        $combinedCaller = $callerClick !== '' && $callerShortClick !== ''
            ? $callerClick.'; '.$callerShortClick
            : ($callerClick !== '' ? $callerClick : $callerShortClick);

        $expr = $combinedCaller !== '' ? $combinedCaller.'; '.$handler : $handler;
        if ($guardDisabled) {
            $expr = "if (!\$el.hasAttribute('data-disabled')) { {$expr}; }";
        }

        return $attributes->except(['x-on:click', '@click'])->merge([
            'x-on:click' => $expr,
        ]);
    }

    /**
     * Split caller attributes between an outer layout wrapper and an inner native form control.
     *
     * @param  list<string>  $extraWrapperKeys
     * @return array{wrapper: ComponentAttributeBag, control: ComponentAttributeBag}
     */
    public static function splitWrapper(
        ComponentAttributeBag $attributes,
        array $extraWrapperKeys = [],
    ): array {
        $wrapperKeys = $extraWrapperKeys === []
            ? self::WRAPPER_ATTRS
            : [...self::WRAPPER_ATTRS, ...$extraWrapperKeys];

        $wrapperAttrs = [];
        $controlAttrs = [];

        foreach ($attributes->getAttributes() as $key => $value) {
            $isWrapper = in_array($key, $wrapperKeys, true)
                || str_starts_with($key, 'x-transition.');

            if ($isWrapper) {
                $wrapperAttrs[$key] = $value;
            } else {
                $controlAttrs[$key] = $value;
            }
        }

        return [
            'wrapper' => new ComponentAttributeBag($wrapperAttrs),
            'control' => new ComponentAttributeBag($controlAttrs),
        ];
    }

    /**
     * Strip Livewire Blade morph markers (`<!--[if BLOCK]><![endif]-->` / `<!--[if ENDBLOCK]><![endif]-->`).
     */
    public static function stripMorphMarkers(string $html): string
    {
        if (! str_contains($html, '<!--[if ')) {
            return $html;
        }

        return str_replace(
            ['<!--[if BLOCK]><![endif]-->', '<!--[if ENDBLOCK]><![endif]-->'],
            '',
            $html,
        );
    }

    /**
     * Determine whether a Blade slot contains meaningful content after stripping Livewire morph markers.
     */
    public static function hasSlotContent(mixed $slot): bool
    {
        if ($slot === null) {
            return false;
        }

        if ($slot instanceof Htmlable) {
            $html = $slot->toHtml();
        } elseif ($slot instanceof Stringable || is_scalar($slot)) {
            $html = (string) $slot;
        } else {
            return false;
        }

        return trim(self::stripMorphMarkers($html)) !== '';
    }

    /**
     * Build a ComponentAttributeBag from conditional attributes, omitting null and false values.
     *
     * @param  array<string, string|int|float|bool|null>  $attributes
     */
    public static function bag(array $attributes = []): ComponentAttributeBag
    {
        $filtered = [];

        foreach ($attributes as $key => $value) {
            if ($value === null || $value === false) {
                continue;
            }

            $filtered[$key] = is_bool($value) ? true : (string) $value;
        }

        return (new ComponentAttributeBag)->merge($filtered);
    }

    /**
     * Build Top-Layer popover anchor attributes (`data-side`, `data-align`, `data-offset`, and optional `data-anchor`).
     *
     * @return array<string, string>
     */
    public static function anchor(
        string $side = 'bottom',
        string $align = 'center',
        int $offset = 6,
        string $target = '$refs.trigger',
    ): array {
        $resolvedSide = self::enum($side, ['top', 'right', 'bottom', 'left'], 'bottom');
        $resolvedAlign = self::enum($align, ['start', 'center', 'end'], 'center');
        $anchorRef = str_starts_with($target, '$refs.') ? substr($target, 6) : $target;

        $attrs = [
            'data-side' => $resolvedSide,
            'data-align' => $resolvedAlign,
            'data-offset' => (string) max(0, $offset),
        ];

        if ($anchorRef !== '' && $anchorRef !== 'trigger') {
            $attrs['data-anchor'] = $anchorRef;
        }

        return $attrs;
    }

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
        if ($field === null
            && $fieldId === null
            && $fieldName === null
            && $fieldInvalid === null
            && $fieldDescribedBy === null
            && $fieldErrorBag === null
            && ! $fieldDisabled
            && ! $fieldRequired) {
            $field = FieldContext::current();
        }

        if ($field !== null) {
            if ($fieldId === null && ! $attributes->has('id')) {
                $fieldId = $field->claimControlId();
            }
            $fieldDescribedBy ??= $field->describedBy();
            $fieldName ??= $field->name;
            $fieldInvalid ??= $field->invalid;
            $fieldErrorBag ??= $field->errorBag;
            $fieldDisabled = $fieldDisabled || $field->disabled;
            $fieldRequired = $fieldRequired || $field->required;
        }

        $attrInvalid = $attributes->has('invalid') ? self::resolveNullableBool($attributes->get('invalid')) : null;
        $attrErrorKey = $attributes->get('error-key');
        $attrErrorBag = $attributes->get('error-bag');
        $attrDisabled = $attributes->has('disabled') && self::resolveBool($attributes->get('disabled'));

        $explicitInvalid = $invalid ?? $attrInvalid ?? $field?->explicitInvalid;
        $resolvedBag = $errorBag ?? (is_string($attrErrorBag) && $attrErrorBag !== '' ? $attrErrorBag : null) ?? $fieldErrorBag ?? 'default';
        $resolvedKey = $errorKey
            ?? (is_string($attrErrorKey) && $attrErrorKey !== '' ? $attrErrorKey : null)
            ?? ($attributes->has('name') || FormControl::hasWireModel($attributes) ? null : ($field !== null ? $field->errorKey : $fieldName));
        $resolvedDisabled = $disabled || ($attributes->has('disabled') ? $attrDisabled : $fieldDisabled);

        $isInvalid = $explicitInvalid
            ?? (FieldError::isInvalid($attributes, null, $resolvedKey, $resolvedBag) ? true : ($fieldInvalid ?? false));

        $attrRequired = $attributes->has('required') ? self::resolveBool($attributes->get('required')) : null;
        $resolvedRequired = $attrRequired ?? $fieldRequired;

        $inherited = [];

        if (! $attributes->has('id') && $fieldId !== null && $fieldId !== '') {
            $inherited['id'] = $fieldId;
        }

        if (! $attributes->has('name') && ! FormControl::hasWireModel($attributes) && $fieldName !== null && $fieldName !== '') {
            $inherited['name'] = $fieldName;
        }

        $describedByParts = [];
        $existingDescribedBy = $attributes->get('aria-describedby');
        if (is_string($existingDescribedBy) && trim($existingDescribedBy) !== '') {
            $describedByParts = preg_split('/\s+/', trim($existingDescribedBy)) ?: [];
        }
        if ($fieldDescribedBy !== null && trim($fieldDescribedBy) !== '') {
            $describedByParts = [
                ...$describedByParts,
                ...(preg_split('/\s+/', trim($fieldDescribedBy)) ?: []),
            ];
        }
        $describedByParts = array_values(array_unique(array_filter(
            $describedByParts,
            static fn (string $token): bool => $token !== '',
        )));
        if ($describedByParts !== []) {
            $inherited['aria-describedby'] = implode(' ', $describedByParts);
        }

        if ($resolvedRequired) {
            $inherited['required'] = true;
        }

        if ($resolvedDisabled) {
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

    /**
     * Resolve and cleanly split attributes for composite form controls into a strongly typed
     * `ControlAttributes` value object (`rootBag()`, `controlBag()`, and `ArrayAccess`).
     *
     * @param  list<string>  $allowedSizes
     * @param  array<string, string|bool|null>  $extra
     */
    public static function splitControl(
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
        array $extra = [],
    ): ControlAttributes {
        $meta = self::control(
            attributes: $attributes,
            slot: $slot,
            size: $size,
            defaultSize: $defaultSize,
            allowedSizes: $allowedSizes,
            status: $status,
            invalid: $invalid,
            errorKey: $errorKey,
            errorBag: $errorBag,
            disabled: $disabled,
            field: $field,
            extra: $extra,
        );

        $explicitId = $attributes->get('id');
        $id = is_string($explicitId) && $explicitId !== ''
            ? $explicitId
            : (is_string($meta['id'] ?? null) ? $meta['id'] : null);

        $explicitDescribedBy = $attributes->get('aria-describedby');
        $describedBy = is_string($meta['aria-describedby'] ?? null)
            ? $meta['aria-describedby']
            : (is_string($explicitDescribedBy) && $explicitDescribedBy !== '' ? $explicitDescribedBy : null);

        $explicitAriaLabel = $attributes->get('aria-label');
        $ariaLabel = is_string($explicitAriaLabel) && $explicitAriaLabel !== ''
            ? $explicitAriaLabel
            : (is_string($meta['aria-label'] ?? null) && $meta['aria-label'] !== '' ? $meta['aria-label'] : null);

        $explicitAriaLabelledBy = $attributes->get('aria-labelledby');
        $ariaLabelledBy = is_string($explicitAriaLabelledBy) && $explicitAriaLabelledBy !== ''
            ? $explicitAriaLabelledBy
            : (is_string($meta['aria-labelledby'] ?? null) && $meta['aria-labelledby'] !== '' ? $meta['aria-labelledby'] : null);

        $isDisabled = ! empty($meta['data-disabled']);
        $isInvalid = ! empty($meta['data-invalid']);
        $isRequired = ! empty($meta['required']);

        $root = $meta;
        unset(
            $root['name'],
            $root['id'],
            $root['required'],
            $root['disabled'],
            $root['aria-describedby'],
            $root['aria-invalid'],
            $root['aria-label'],
            $root['aria-labelledby'],
        );

        if ($isRequired) {
            $root['data-required'] = true;
        }

        $control = [];
        if ($id !== null) {
            $control['id'] = $id;
        }
        if ($isDisabled) {
            $control['data-disabled'] = true;
            $control['aria-disabled'] = 'true';
        }
        if ($isRequired) {
            $control['aria-required'] = 'true';
        }
        if ($isInvalid) {
            $control['aria-invalid'] = 'true';
        }
        if ($describedBy !== null) {
            $control['aria-describedby'] = $describedBy;
        }
        if ($ariaLabel !== null) {
            $control['aria-label'] = $ariaLabel;
        }
        if ($ariaLabelledBy !== null) {
            $control['aria-labelledby'] = $ariaLabelledBy;
        }

        return new ControlAttributes(
            root: $root,
            control: $control,
            id: $id,
            describedBy: $describedBy,
            ariaLabel: $ariaLabel,
            ariaLabelledBy: $ariaLabelledBy,
            disabled: $isDisabled,
            invalid: $isInvalid,
            required: $isRequired,
            rootExcept: self::COMPOSITE_ROOT_EXCEPT,
        );
    }
}
