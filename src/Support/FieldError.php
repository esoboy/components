<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Contracts\Support\MessageBag;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ViewErrorBag;
use Illuminate\View\ComponentAttributeBag;

final class FieldError
{
    public static function key(ComponentAttributeBag $attributes, ?string $errorKey = null): ?string
    {
        if ($errorKey !== null && $errorKey !== '') {
            return self::normalizeKey($errorKey);
        }

        $name = $attributes->get('name');
        if (is_string($name) && $name !== '') {
            return self::normalizeKey($name);
        }

        $model = FormControl::modelPath($attributes);
        if ($model !== null && $model !== '') {
            return self::normalizeKey($model);
        }

        return null;
    }

    public static function isInvalid(
        ComponentAttributeBag $attributes,
        ?bool $invalid = null,
        ?string $errorKey = null,
        string $errorBag = 'default',
    ): bool {
        if ($invalid !== null) {
            return $invalid;
        }

        $key = self::key($attributes, $errorKey);
        if ($key === null) {
            return false;
        }

        return self::bag($errorBag)?->has($key) ?? false;
    }

    public static function firstMessage(
        ?string $key,
        string $errorBag = 'default',
    ): ?string {
        if ($key === null || $key === '') {
            return null;
        }

        $normalized = self::normalizeKey($key);
        $bag = self::bag($errorBag);

        if ($bag === null || ! $bag->has($normalized)) {
            return null;
        }

        $message = $bag->first($normalized);

        return $message !== '' ? $message : null;
    }

    public static function normalizeKey(string $key): string
    {
        $trimmed = trim($key);
        $withoutEmpty = preg_replace('/\[\]/', '', $trimmed) ?? $trimmed;
        $dotted = preg_replace('/\[([\'"]?)([^\[\]]+?)\1\]/', '.$2', $withoutEmpty) ?? $withoutEmpty;

        return ltrim($dotted, '.');
    }

    private static function bag(string $errorBag): ?MessageBag
    {
        $shared = View::shared('errors');

        if ($shared instanceof ViewErrorBag) {
            return $shared->getBag($errorBag);
        }

        if ($shared instanceof MessageBag) {
            return $shared;
        }

        return null;
    }
}
