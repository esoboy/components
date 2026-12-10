<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use ArrayAccess;
use Illuminate\View\ComponentAttributeBag;
use LogicException;

/**
 * Strongly typed value object returned by `UiAttributes::splitControl()`.
 * Implements `ArrayAccess` for seamless backwards compatibility with array destructuring/indexing.
 *
 * @implements ArrayAccess<string, mixed>
 */
final readonly class ControlAttributes implements ArrayAccess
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

    public function offsetExists(mixed $offset): bool
    {
        return property_exists($this, $offset);
    }

    public function offsetGet(mixed $offset): mixed
    {
        return match ($offset) {
            'root' => $this->root,
            'control' => $this->control,
            'id' => $this->id,
            'describedBy' => $this->describedBy,
            'ariaLabel' => $this->ariaLabel,
            'ariaLabelledBy' => $this->ariaLabelledBy,
            'disabled' => $this->disabled,
            'invalid' => $this->invalid,
            'required' => $this->required,
            'rootExcept' => $this->rootExcept,
            default => null,
        };
    }

    public function offsetSet(mixed $offset, mixed $value): void
    {
        throw new LogicException('ControlAttributes is immutable.');
    }

    public function offsetUnset(mixed $offset): void
    {
        throw new LogicException('ControlAttributes is immutable.');
    }
}
