<?php

declare(strict_types=1);

namespace Esoboy\Ui\View\Components;

use Esoboy\Ui\Support\FieldContext;
use Esoboy\Ui\Support\UiAttributes;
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
        ?string $errorBag = 'default',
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
            invalid: UiAttributes::resolveNullableBool($invalid),
            disabled: UiAttributes::resolveBool($disabled),
            required: UiAttributes::resolveBool($required),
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
}
