<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Support\HtmlString;

final class FieldContext
{
    private static ?FieldContextStack $fallbackStack = null;

    private bool $controlIdClaimed = false;

    public function __construct(
        public readonly ?string $id,
        public readonly ?string $name,
        public readonly ?string $errorKey,
        public readonly string $errorBag,
        public readonly bool $invalid,
        public readonly bool $disabled,
        public readonly bool $required,
        public readonly ?string $descriptionId,
        public readonly ?string $errorId,
        public readonly ?bool $explicitInvalid = null,
    ) {}

    public static function push(?self $context): int
    {
        return self::stack()->push($context);
    }

    public static function pop(?int $scopeId = null): void
    {
        self::stack()->pop($scopeId);
    }

    public static function current(): ?self
    {
        return self::stack()->current();
    }

    public static function flush(): void
    {
        self::stack()->flush();
    }

    public static function resetIds(): void
    {
        self::stack()->resetIds();
    }

    /**
     * Claim the field's primary control ID once so multiple controls inside a single
     * `<x-ui::field>` never emit duplicate DOM IDs.
     */
    public function claimControlId(): ?string
    {
        if ($this->id === null || $this->controlIdClaimed) {
            return null;
        }

        $this->controlIdClaimed = true;

        return $this->id;
    }

    /**
     * Deterministically resolve field metadata for `<x-ui::field>` scoped FieldContext stack.
     * Returns null when the control is not inside a `<x-ui::field>` with identifying props.
     * Unnamed fields (no `id`, `name`, or `errorKey`) intentionally leave `$id` null to prevent duplicate DOM IDs.
     */
    public static function resolve(
        ?string $id = null,
        ?string $name = null,
        ?string $errorKey = null,
        ?string $errorBag = null,
        ?bool $invalid = null,
        bool $disabled = false,
        bool $required = false,
        bool $disambiguate = false,
    ): ?self {
        $hasIdentity = ($id !== null && $id !== '')
            || ($name !== null && $name !== '')
            || ($errorKey !== null && $errorKey !== '')
            || ($errorBag !== null && $errorBag !== '' && $errorBag !== 'default')
            || $invalid !== null
            || $disabled
            || $required;

        if (! $hasIdentity) {
            return null;
        }

        $bag = ($errorBag !== null && $errorBag !== '') ? $errorBag : 'default';

        $resolvedKey = ($errorKey !== null && $errorKey !== '')
            ? FieldError::normalizeKey($errorKey)
            : ($name !== null && $name !== '' ? FieldError::normalizeKey($name) : null);

        if ($id !== null && $id !== '') {
            $resolvedId = $id;
        } elseif ($resolvedKey !== null) {
            $baseId = DomId::slug($resolvedKey, 'ui-field-');
            $resolvedId = $disambiguate ? self::stack()->allocateId($baseId) : $baseId;
        } else {
            $resolvedId = null;
        }

        $isInvalid = $invalid ?? ($resolvedKey !== null && FieldError::firstMessage($resolvedKey, $bag) !== null);

        return new self(
            id: $resolvedId,
            name: ($name !== null && $name !== '') ? $name : null,
            errorKey: $resolvedKey,
            errorBag: $bag,
            invalid: $isInvalid,
            disabled: $disabled,
            required: $required,
            descriptionId: $resolvedId !== null ? $resolvedId.'-description' : null,
            errorId: $resolvedId !== null ? $resolvedId.'-error' : null,
            explicitInvalid: $invalid,
        );
    }

    public function describedBy(): ?string
    {
        if ($this->descriptionId === null) {
            return null;
        }

        return $this->errorId !== null
            ? $this->descriptionId.' '.$this->errorId
            : $this->descriptionId;
    }

    /**
     * Strip dangling auto-generated `aria-describedby` references when a Field omits description or error elements.
     */
    public static function finalizeSlot(string $slotHtml, ?self $field): HtmlString
    {
        if ($field === null || $field->id === null) {
            return new HtmlString($slotHtml);
        }

        $missing = [];
        if ($field->descriptionId !== null && ! str_contains($slotHtml, 'id="'.$field->descriptionId.'"')) {
            $missing[] = $field->descriptionId;
        }
        if ($field->errorId !== null && ! str_contains($slotHtml, 'id="'.$field->errorId.'"')) {
            $missing[] = $field->errorId;
        }

        if ($missing === []) {
            return new HtmlString($slotHtml);
        }

        $cleaned = preg_replace_callback(
            '/\saria-describedby="([^"]*)"/',
            static function (array $matches) use ($missing): string {
                $tokens = array_values(array_filter(
                    preg_split('/\s+/', trim($matches[1])) ?: [],
                    static fn (string $token): bool => $token !== '' && ! in_array($token, $missing, true),
                ));

                return $tokens === [] ? '' : ' aria-describedby="'.implode(' ', $tokens).'"';
            },
            $slotHtml,
        );

        return new HtmlString($cleaned ?? $slotHtml);
    }

    private static function stack(): FieldContextStack
    {
        if (function_exists('app') && app()->bound(FieldContextStack::class)) {
            /** @var FieldContextStack $bound */
            $bound = app(FieldContextStack::class);

            return $bound;
        }

        return self::$fallbackStack ??= new FieldContextStack;
    }
}
