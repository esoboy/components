<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Backwards-compatible facade for standalone editor assets, backed by `UiAssets`.
 */
final class EditorAssets
{
    public const string DIRECTORY = UiAssets::DIRECTORY;

    public const string PUBLIC_DIRECTORY = UiAssets::PUBLIC_DIRECTORY;

    public static function path(string $file): string
    {
        return UiAssets::path($file);
    }

    public static function version(string $file): string
    {
        return UiAssets::version($file);
    }

    public static function url(string $file): string
    {
        return UiAssets::url($file);
    }

    public function __invoke(Request $request, string $version, string $file): BinaryFileResponse
    {
        return (new UiAssets)($request, $version, $file);
    }
}
