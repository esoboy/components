<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use InvalidArgumentException;

final class ComponentStatus
{
    /** @var list<string> */
    public const array ALL = ['classic', 'info', 'success', 'warning', 'danger'];

    public static function resolve(?string $status): ?string
    {
        if ($status === null || $status === '') {
            return null;
        }

        if (! in_array($status, self::ALL, true)) {
            throw new InvalidArgumentException(sprintf(
                'Invalid component status [%s]. Expected one of: %s.',
                $status,
                implode(', ', self::ALL),
            ));
        }

        return $status;
    }
}
