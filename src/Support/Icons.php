<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

final class Icons
{
    /** @var array<string, string>|null Built-in icons used internally by Esoboy UI templates */
    private static ?array $core = null;

    /** @var array<string, array<string, string>> Loaded per-prefix icon shards */
    private static array $shards = [];

    /** @var list<string>|null Lightweight icon name index (without SVG payloads) */
    private static ?array $names = null;

    /** @var array<string, true>|null O(1) existence lookup set */
    private static ?array $nameSet = null;

    public static function svg(string $name): ?string
    {
        if ($name === '') {
            return null;
        }

        $core = self::core();
        if (isset($core[$name])) {
            return $core[$name];
        }

        return self::shard($name)[$name] ?? null;
    }

    public static function exists(string $name): bool
    {
        if ($name === '') {
            return false;
        }

        if (isset(self::core()[$name])) {
            return true;
        }

        return isset(self::nameSet()[$name]);
    }

    /**
     * @return list<string>
     */
    public static function names(): array
    {
        if (self::$names !== null) {
            return self::$names;
        }

        $namesPath = self::iconsDir().'/names.php';
        if (is_file($namesPath)) {
            /** @var list<string> $names */
            $names = require $namesPath;

            return self::$names = $names;
        }

        // Legacy fallback if catalog.php exists without shards
        $legacyPath = self::iconsDir().'/catalog.php';
        if (is_file($legacyPath)) {
            /** @var array<string, string> $catalog */
            $catalog = require $legacyPath;

            return self::$names = array_keys($catalog);
        }

        return self::$names = [];
    }

    /**
     * Search Lucide icons with ranked relevance (exact > prefix > contains)
     * using only the lightweight name index (zero SVG payload loaded).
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
    private static function core(): array
    {
        if (self::$core !== null) {
            return self::$core;
        }

        $path = self::iconsDir().'/core.php';
        if (! is_file($path)) {
            return self::$core = [];
        }

        /** @var array<string, string> $icons */
        $icons = require $path;

        return self::$core = $icons;
    }

    /**
     * @return array<string, string>
     */
    private static function shard(string $name): array
    {
        $first = strtolower($name[0]);
        $key = ctype_alnum($first) ? $first : '_';

        if (isset(self::$shards[$key])) {
            return self::$shards[$key];
        }

        $path = self::iconsDir().'/chunks/'.$key.'.php';
        if (is_file($path)) {
            /** @var array<string, string> $icons */
            $icons = require $path;

            return self::$shards[$key] = $icons;
        }

        // Legacy fallback if shards have not been generated yet
        $legacyPath = self::iconsDir().'/catalog.php';
        if (is_file($legacyPath)) {
            /** @var array<string, string> $catalog */
            $catalog = require $legacyPath;

            return self::$shards[$key] = $catalog;
        }

        return self::$shards[$key] = [];
    }

    /**
     * @return array<string, true>
     */
    private static function nameSet(): array
    {
        if (self::$nameSet !== null) {
            return self::$nameSet;
        }

        return self::$nameSet = array_fill_keys(self::names(), true);
    }

    private static function iconsDir(): string
    {
        return dirname(__DIR__, 2).'/resources/icons';
    }
}
