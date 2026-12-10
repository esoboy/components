<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

final class DomId
{
    /**
     * Produce a deterministic ASCII-safe slug suitable for DOM IDs,
     * falling back to an xxh64 digest for non-ASCII keys.
     */
    public static function slug(string $value, string $prefix = ''): string
    {
        $slug = trim((string) preg_replace('/[^a-zA-Z0-9_-]+/', '-', $value), '-');
        $token = $slug !== '' ? $slug : substr(hash('xxh64', $value), 0, 8);

        return $prefix !== '' ? $prefix.$token : $token;
    }

    /**
     * Build a deterministic, collision-resistant DOM ID token for tab triggers & panels.
     */
    public static function tab(string $value): string
    {
        $slug = preg_replace('/[^A-Za-z0-9_-]/', '', $value) ?? '';
        if ($slug === '' || $slug !== $value) {
            return ($slug !== '' ? $slug.'-' : '').substr(hash('xxh64', $value), 0, 8);
        }

        return $slug;
    }
}
