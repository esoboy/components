<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use InvalidArgumentException;

final class ComponentVariant
{
    /** @var list<string> Shared surface & action variant preset (Button, Badge, Bubble, Item, Alert, Toast, Toggle, etc.) */
    public const array ALL = ['default', 'secondary', 'outline', 'ghost', 'link'];

    /** @var list<string> Semantic status names and non-variant aliases forbidden as variants (use `status` instead) */
    public const array FORBIDDEN = ['destructive', 'danger', 'error', 'success', 'warning', 'info', 'type'];

    /**
     * Resolve a component's semantic variant against its allowed list.
     * Each component defines its own semantic variants; shared functions reuse unified names,
     * while semantic status colors must always use `status` rather than `variant`.
     *
     * @param  list<string>  $allowed
     */
    public static function resolve(?string $variant, string $default = 'default', array $allowed = self::ALL): string
    {
        if ($variant === null || $variant === '') {
            return $default;
        }

        if (in_array($variant, self::FORBIDDEN, true) || ! in_array($variant, $allowed, true)) {
            throw new InvalidArgumentException(sprintf(
                'Invalid component variant [%s]. Expected one of: %s.',
                $variant,
                implode(', ', $allowed),
            ));
        }

        return $variant;
    }
}
