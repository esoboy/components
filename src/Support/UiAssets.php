<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Unified on-demand package asset registry & HTTP controller for lazy `@assets` bundles
 * (`editor.css`, `editor.js`, and lazy canvas component chunks like `chunks/cropper.js`).
 *
 * Uses build-time `dist/manifest.json` SHA-256 hashes for immutable HTTP caching,
 * serving published copies from `public/vendor/esoboy/ui/` when verified up-to-date.
 */
final class UiAssets
{
    public const string DIRECTORY = __DIR__.'/../../dist';

    public const string PUBLIC_DIRECTORY = 'vendor/esoboy/ui';

    /** @var array<string, array{hash: string, mime: string}>|null */
    private static ?array $manifest = null;

    /** @var array<string, string> */
    private static array $runtimeHashes = [];

    public static function path(string $file): string
    {
        $normalized = self::normalizeFile($file);
        abort_unless($normalized !== null && self::entry($normalized) !== null, 404);

        return self::DIRECTORY.'/'.$normalized;
    }

    public static function version(string $file): string
    {
        $normalized = self::normalizeFile($file);
        $entry = $normalized !== null ? self::entry($normalized) : null;
        abort_unless($normalized !== null && $entry !== null, 404);

        $path = self::DIRECTORY.'/'.$normalized;
        abort_unless(is_file($path), 404);

        if ($entry['hash'] !== '') {
            return $entry['hash'];
        }

        return self::fileHash($path);
    }

    public static function url(string $file): string
    {
        $normalized = self::normalizeFile($file);
        abort_unless($normalized !== null, 404);

        $version = self::version($normalized);
        $relativePath = self::PUBLIC_DIRECTORY.'/'.$normalized;
        $published = public_path($relativePath);

        if (is_file($published) && self::fileHash($published) === $version) {
            return asset($relativePath).'?v='.$version;
        }

        return route('esoboy.ui.asset', ['file' => $normalized, 'version' => $version]);
    }

    /**
     * Return all publishable lazy assets as `[sourcePath => publicPath]`.
     *
     * @return array<string, string>
     */
    public static function publishMap(): array
    {
        $map = [];

        foreach (array_keys(self::entries()) as $file) {
            $source = self::DIRECTORY.'/'.$file;
            if (is_file($source)) {
                $map[$source] = public_path(self::PUBLIC_DIRECTORY.'/'.$file);
            }
        }

        return $map;
    }

    /**
     * Clear cached manifest & runtime hashes (useful for tests or hot rebuilds).
     */
    public static function flushCache(): void
    {
        self::$manifest = null;
        self::$runtimeHashes = [];
    }

    public function __invoke(Request $request, string $version, string $file): BinaryFileResponse
    {
        $normalized = self::normalizeFile($file);
        $entry = $normalized !== null ? self::entry($normalized) : null;
        abort_unless($normalized !== null && $entry !== null, 404);

        $expectedVersion = self::version($normalized);
        abort_unless($version === $expectedVersion, 404);

        $response = response()->file(self::DIRECTORY.'/'.$normalized, [
            'Content-Type' => $entry['mime'],
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ])->setEtag($expectedVersion);
        $response->isNotModified($request);

        return $response;
    }

    /**
     * @return array{hash: string, mime: string}|null
     */
    private static function entry(string $file): ?array
    {
        return self::entries()[$file] ?? null;
    }

    /**
     * @return array<string, array{hash: string, mime: string}>
     */
    private static function entries(): array
    {
        if (self::$manifest !== null) {
            return self::$manifest;
        }

        $manifestPath = self::DIRECTORY.'/manifest.json';
        if (is_file($manifestPath)) {
            $raw = file_get_contents($manifestPath);
            if (is_string($raw)) {
                $decoded = json_decode($raw, true);
                if (is_array($decoded) && is_array($decoded['assets'] ?? null)) {
                    $parsed = [];
                    foreach ($decoded['assets'] as $name => $meta) {
                        if (! is_string($name) || ! is_array($meta)) {
                            continue;
                        }
                        $normalized = self::normalizeFile($name);
                        if ($normalized === null) {
                            continue;
                        }
                        $hash = is_string($meta['hash'] ?? null) ? $meta['hash'] : '';
                        $mime = is_string($meta['mime'] ?? null)
                            ? $meta['mime']
                            : self::mimeForFile($normalized);
                        if ($mime !== null) {
                            $parsed[$normalized] = ['hash' => $hash, 'mime' => $mime];
                        }
                    }

                    if ($parsed !== []) {
                        return self::$manifest = $parsed;
                    }
                }
            }
        }

        return self::$manifest = [];
    }

    private static function normalizeFile(string $file): ?string
    {
        $normalized = ltrim(str_replace('\\', '/', $file), '/');
        if (
            $normalized === ''
            || str_contains($normalized, '..')
            || str_contains($normalized, "\0")
            || preg_match('/^[a-zA-Z0-9._\/-]+\.(?:css|js)$/', $normalized) !== 1
        ) {
            return null;
        }

        return $normalized;
    }

    private static function mimeForFile(string $file): ?string
    {
        if (str_ends_with($file, '.css')) {
            return 'text/css; charset=utf-8';
        }

        if (str_ends_with($file, '.js')) {
            return 'text/javascript; charset=utf-8';
        }

        return null;
    }

    private static function fileHash(string $path): string
    {
        clearstatcache(true, $path);
        $mtime = filemtime($path);
        $size = filesize($path);
        $cacheKey = $path.'@'.(is_int($mtime) ? (string) $mtime : '0').':'.(is_int($size) ? (string) $size : '0');

        if (! isset(self::$runtimeHashes[$cacheKey])) {
            $hash = hash_file('sha256', $path);
            abort_unless(is_string($hash), 404);
            self::$runtimeHashes[$cacheKey] = substr($hash, 0, 32);
        }

        return self::$runtimeHashes[$cacheKey];
    }
}
