<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class EditorAssets
{
    public const string DIRECTORY = __DIR__.'/../../dist';

    public const string PUBLIC_DIRECTORY = 'vendor/esoboy/ui';

    /** @var array<string, string> */
    private const array TYPES = [
        'editor.css' => 'text/css; charset=utf-8',
        'editor.js' => 'text/javascript; charset=utf-8',
    ];

    public static function path(string $file): string
    {
        abort_unless(isset(self::TYPES[$file]), 404);

        return self::DIRECTORY.'/'.$file;
    }

    public static function version(string $file): string
    {
        $path = self::path($file);
        abort_unless(is_file($path), 404);

        $mtime = filemtime($path);
        $cacheKey = $path.'@'.(is_int($mtime) ? (string) $mtime : '0');

        /** @var array<string, string> $versions */
        static $versions = [];

        if (! isset($versions[$cacheKey])) {
            $hash = hash_file('xxh128', $path);
            abort_unless(is_string($hash), 404);
            $versions[$cacheKey] = $hash;
        }

        return $versions[$cacheKey];
    }

    public static function url(string $file): string
    {
        $version = self::version($file);
        $relativePath = self::PUBLIC_DIRECTORY.'/'.$file;
        $published = public_path($relativePath);

        if (is_file($published) && hash_file('xxh128', $published) === $version) {
            return asset($relativePath).'?v='.$version;
        }

        return route('esoboy.ui.editor-asset', ['file' => $file, 'version' => $version]);
    }

    public function __invoke(Request $request, string $file, string $version): BinaryFileResponse
    {
        abort_unless($version === self::version($file), 404);

        $response = response()->file(self::path($file), [
            'Content-Type' => self::TYPES[$file],
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ])->setEtag($version);
        $response->isNotModified($request);

        return $response;
    }
}
