<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

final class FileSize
{
    /**
     * Parse human-readable file sizes (e.g. `5MB`, `1.5 GB`, `512KB`, or numeric bytes) into bytes.
     */
    public static function parseBytes(mixed $raw): ?int
    {
        if ($raw === null || $raw === '') {
            return null;
        }

        if (is_int($raw) || is_float($raw)) {
            $bytes = (int) round((float) $raw);

            return $bytes > 0 ? $bytes : null;
        }

        if (! is_string($raw)) {
            return null;
        }

        $trimmed = trim($raw);
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb|tb|k|m|g|t)?$/i', $trimmed, $match) !== 1) {
            return null;
        }

        $num = (float) $match[1];
        $unit = strtolower($match[2] ?? 'b');
        $multiplier = match ($unit) {
            'k', 'kb' => 1024,
            'm', 'mb' => 1024 * 1024,
            'g', 'gb' => 1024 * 1024 * 1024,
            't', 'tb' => 1024 * 1024 * 1024 * 1024,
            default => 1,
        };

        $bytes = (int) round($num * $multiplier);

        return $bytes > 0 ? $bytes : null;
    }

    /**
     * Format byte counts into a compact human-readable label (e.g. `512 B`, `1.5 MB`, `2 GB`).
     */
    public static function format(int|float $bytes, int $precision = 1, bool $trimTrailingZeros = true): string
    {
        $size = max(0.0, (float) $bytes);

        if ($size < 1024) {
            return ((int) round($size)).' B';
        }

        $units = ['KB', 'MB', 'GB', 'TB'];
        $value = $size / 1024;
        $index = 0;

        while ($value >= 1024 && $index < count($units) - 1) {
            $value /= 1024;
            $index++;
        }

        $formatted = number_format($value, max(0, $precision), '.', '');
        if ($precision > 0 && $trimTrailingZeros) {
            $formatted = rtrim(rtrim($formatted, '0'), '.');
        }

        return $formatted.' '.$units[$index];
    }
}
