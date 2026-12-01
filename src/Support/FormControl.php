<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\View\ComponentAttributeBag;

final class FormControl
{
    public static function modelDirective(ComponentAttributeBag $attributes): ?string
    {
        $models = $attributes->whereStartsWith('wire:model');
        $directive = array_key_first($models->all());

        return is_string($directive) ? $directive : null;
    }

    public static function modelPath(ComponentAttributeBag $attributes): ?string
    {
        $models = $attributes->whereStartsWith('wire:model');
        $value = $models->first();

        if (! is_string($value) || $value === '') {
            return null;
        }

        return FieldError::normalizeKey($value);
    }

    public static function hasWireModel(ComponentAttributeBag $attributes): bool
    {
        return self::modelDirective($attributes) !== null;
    }

    public static function wireModelBag(ComponentAttributeBag $attributes): ComponentAttributeBag
    {
        return $attributes->whereStartsWith('wire:model');
    }

    /**
     * Determine whether the attributes declare a Livewire action or explicit loading directive
     * (excluding passive directives like wire:key, wire:ignore, and wire:navigate).
     */
    public static function hasWireAction(ComponentAttributeBag $attributes): bool
    {
        foreach (array_keys($attributes->all()) as $key) {
            if (! str_starts_with($key, 'wire:')) {
                continue;
            }

            foreach (['wire:click', 'wire:submit', 'wire:target', 'wire:loading', 'wire:dblclick'] as $prefix) {
                if ($key === $prefix || str_starts_with($key, $prefix.'.')) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Infer wire:target from wire:click* or explicit wire:target for button loading state.
     */
    public static function loadingTarget(ComponentAttributeBag $attributes): ?string
    {
        $explicit = $attributes->get('wire:target');
        if (is_string($explicit) && $explicit !== '') {
            return $explicit;
        }

        $click = $attributes->get('wire:click');
        if (! is_string($click) || $click === '') {
            $click = $attributes->whereStartsWith('wire:click.')->first();
        }

        if (! is_string($click) || $click === '') {
            return null;
        }

        $action = trim($click);
        if (str_starts_with($action, '$')) {
            return null;
        }

        return preg_replace('/\s*\(.*$/', '', $action) ?: null;
    }
}
