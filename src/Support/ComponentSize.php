<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use InvalidArgumentException;

final class ComponentSize
{
    /** @var list<string> Canonical global size ladder */
    public const array ALL = [
        '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', 'full',
        'icon-xs', 'icon-sm', 'icon', 'icon-lg',
    ];

    /** @var list<string> Standard 4-step form & control scale */
    public const array CONTROL = ['xs', 'sm', 'md', 'lg'];

    /** @var list<string> Button & toggle scale (control + square icon sizes) */
    public const array BUTTON = ['xs', 'sm', 'md', 'lg', 'icon-xs', 'icon-sm', 'icon', 'icon-lg'];

    /** @var list<string> Icon, avatar & spinner scale */
    public const array MEDIA = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];

    /** @var list<string> Dialog, alert-dialog & sheet container scale */
    public const array CONTAINER = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'full'];

    /** @var list<string> Typography & statistic scale */
    public const array TYPOGRAPHY = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'];

    /**
     * @param  list<string>  $allowed
     */
    public static function resolve(?string $size, string $default = 'md', array $allowed = self::CONTROL): string
    {
        if ($size === null || $size === '') {
            return $default;
        }

        if (! in_array($size, self::ALL, true) || ! in_array($size, $allowed, true)) {
            throw new InvalidArgumentException(sprintf(
                'Invalid component size [%s]. Expected one of: %s.',
                $size,
                implode(', ', $allowed),
            ));
        }

        return $size;
    }
}
