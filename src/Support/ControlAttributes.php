<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\View\ComponentAttributeBag;

/**
 * Strongly typed value object returned by `UiAttributes::splitControl()`.
 */
final readonly class ControlAttributes
{
    /**
     * @param  array<string, string|bool>  $root
     * @param  array<string, string|bool>  $control
     * @param  list<string>  $rootExcept
     */
    public function __construct(
        public array $root,
        public array $control,
        public ?string $id,
        public ?string $describedBy,
        public ?string $ariaLabel,
        public ?string $ariaLabelledBy,
        public bool $disabled,
        public bool $invalid,
        public bool $required,
        public array $rootExcept,
    ) {}

    /**
     * Build the filtered & merged root container attribute bag.
     *
     * @param  list<string>  $extraExcept
     * @param  array<string, string|int|float|bool|null>  $extra
     */
    public function rootBag(
        ComponentAttributeBag $attributes,
        array $extraExcept = [],
        array $extra = [],
    ): ComponentAttributeBag {
        $except = $extraExcept === [] ? $this->rootExcept : [...$this->rootExcept, ...$extraExcept];
        $merged = $this->root;

        foreach ($extra as $key => $value) {
            if ($value === null || $value === false) {
                continue;
            }
            $merged[$key] = is_bool($value) ? true : (string) $value;
        }

        return $attributes->except($except)->merge($merged);
    }

    /**
     * Build the inner focusable control attribute bag merged with component-specific attributes.
     *
     * @param  array<string, string|int|float|bool|null>  $extra
     */
    public function controlBag(array $extra = []): ComponentAttributeBag
    {
        return UiAttributes::bag([...$this->control, ...$extra]);
    }
}
