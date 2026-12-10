<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use InvalidArgumentException;

enum ContentFormat: string
{
    case Html = 'html';
    case Markdown = 'markdown';

    /** @return list<string> */
    public static function values(): array
    {
        return array_map(static fn (self $case): string => $case->value, self::cases());
    }

    public static function resolve(mixed $format, string $attribute = 'input-type'): self
    {
        if ($format instanceof self) {
            return $format;
        }

        if ($format === null || $format === '') {
            throw new InvalidArgumentException(sprintf(
                'Missing required %s. Expected one of: %s.',
                $attribute,
                implode(', ', self::values()),
            ));
        }

        if (! is_string($format)) {
            $formatted = is_scalar($format) ? (string) $format : get_debug_type($format);

            throw new InvalidArgumentException(sprintf(
                'Invalid %s [%s]. Expected one of: %s.',
                $attribute,
                $formatted,
                implode(', ', self::values()),
            ));
        }

        $resolved = self::tryFrom($format);
        if ($resolved === null) {
            throw new InvalidArgumentException(sprintf(
                'Invalid %s [%s]. Expected one of: %s.',
                $attribute,
                $format,
                implode(', ', self::values()),
            ));
        }

        return $resolved;
    }
}
