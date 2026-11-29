<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

final class Icons
{
    /** @var array<string, string>|null */
    private static ?array $catalog = null;

    public static function svg(string $name): ?string
    {
        return self::catalog()[$name] ?? null;
    }

    public static function exists(string $name): bool
    {
        return isset(self::catalog()[$name]);
    }

    /**
     * @return list<string>
     */
    public static function names(): array
    {
        return array_keys(self::catalog());
    }

    /**
     * Search Lucide icons with ranked relevance (exact > prefix > contains).
     *
     * @return list<string>
     */
    public static function search(string $query = '', int $limit = 40): array
    {
        $limit = max(1, $limit);
        $needle = strtolower(trim($query));
        $names = self::names();

        if ($needle === '') {
            return array_slice($names, 0, $limit);
        }

        $exact = [];
        $prefix = [];
        $contains = [];

        foreach ($names as $name) {
            if ($name === $needle) {
                $exact[] = $name;
            } elseif (str_starts_with($name, $needle)) {
                $prefix[] = $name;
            } elseif (str_contains($name, $needle)) {
                $contains[] = $name;
            }
        }

        return array_slice([...$exact, ...$prefix, ...$contains], 0, $limit);
    }

    /**
     * @return array<string, string>
     */
    private static function catalog(): array
    {
        if (self::$catalog !== null) {
            return self::$catalog;
        }

        $path = dirname(__DIR__, 2).'/resources/icons/catalog.php';
        if (! is_file($path)) {
            return self::$catalog = [];
        }

        /** @var array<string, string> $icons */
        $icons = require $path;

        return self::$catalog = $icons;
    }
}
