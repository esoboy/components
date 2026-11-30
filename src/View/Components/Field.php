<?php

declare(strict_types=1);

namespace Esoboy\Ui\View\Components;

use Esoboy\Ui\Support\FieldContext;
use Illuminate\Contracts\View\View;
use Illuminate\View\Component;

final class Field extends Component
{
    public readonly string $orientation;

    public readonly ?FieldContext $field;

    public readonly int $fieldScopeId;

    public function __construct(
        ?string $name = null,
        ?string $id = null,
        ?string $errorKey = null,
        string $errorBag = 'default',
        mixed $invalid = null,
        mixed $disabled = false,
        mixed $required = false,
        string $orientation = 'vertical',
    ) {
        $this->orientation = in_array($orientation, ['vertical', 'horizontal', 'responsive'], true)
            ? $orientation
            : 'vertical';

        $this->field = FieldContext::resolve(
            id: $id,
            name: $name,
            errorKey: $errorKey,
            errorBag: $errorBag,
            invalid: $invalid !== null ? filter_var($invalid, FILTER_VALIDATE_BOOLEAN) : null,
            disabled: self::resolveBool($disabled),
            required: self::resolveBool($required),
        );

        $this->fieldScopeId = FieldContext::push($this->field);
    }

    public function render(): View
    {
        /** @var view-string $viewName */
        $viewName = 'ui::components.field.index';

        return view($viewName);
    }

    public function __destruct()
    {
        FieldContext::pop($this->fieldScopeId);
    }

    private static function resolveBool(mixed $value): bool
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
}
