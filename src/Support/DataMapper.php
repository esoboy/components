<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use BackedEnum;
use UnitEnum;

final class DataMapper
{
    /**
     * @param  iterable<mixed>  $items
     * @return list<array{value: string|int, label: string, disabled: bool, raw: mixed}>
     */
    public static function options(
        iterable $items,
        string $valueKey = 'value',
        string $labelKey = 'label',
        string $disabledKey = 'disabled',
    ): array {
        $result = [];

        foreach ($items as $key => $item) {
            $mapped = self::mapItem($item, $key, $valueKey, $labelKey, $disabledKey);
            if ($mapped !== null) {
                $result[] = $mapped;
            }
        }

        return $result;
    }

    /**
     * @param  iterable<mixed>  $nodes
     * @return list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}>
     */
    public static function tree(
        iterable $nodes,
        string $valueKey = 'value',
        string $labelKey = 'label',
        string $childrenKey = 'children',
        string $disabledKey = 'disabled',
    ): array {
        $result = [];

        foreach ($nodes as $key => $node) {
            $mapped = self::mapItem($node, $key, $valueKey, $labelKey, $disabledKey);
            if ($mapped === null) {
                continue;
            }

            $rawChildren = is_array($node) || is_object($node)
                ? data_get($node, $childrenKey)
                : null;

            $mapped['children'] = is_iterable($rawChildren)
                ? self::tree($rawChildren, $valueKey, $labelKey, $childrenKey, $disabledKey)
                : [];

            $result[] = $mapped;
        }

        return $result;
    }

    /**
     * Tree and TreeSelect only need the immediate edges, not a copy of every ancestor.
     *
     * @param  list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}>  $nodes
     * @return array<string, array{label: string, disabled: bool, parent: ?string, children: list<string>}>
     */
    public static function treeIndex(array $nodes, ?string $parent = null): array
    {
        $map = [];
        foreach ($nodes as $node) {
            $id = (string) $node['value'];
            /** @var list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}> $children */
            $children = $node['children'];
            $map[$id] = [
                'label' => $node['label'],
                'disabled' => $node['disabled'],
                'parent' => $parent,
                'children' => array_map(static fn (array $child): string => (string) $child['value'], $children),
            ];
            if ($children !== []) {
                $map += self::treeIndex($children, $id);
            }
        }

        return $map;
    }

    /**
     * Flatten a mapped tree into an associative lookup map keyed by stringified value.
     *
     * @param  list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}>  $nodes
     * @param  list<string>  $parentPath
     * @param  list<string>  $parentLabels
     * @return array<string, array{value: string, label: string, disabled: bool, parent: ?string, path: list<string>, labels: list<string>, children: list<string>}>
     */
    public static function flattenTree(array $nodes, array $parentPath = [], array $parentLabels = []): array
    {
        $map = [];

        foreach ($nodes as $node) {
            $val = (string) $node['value'];
            $path = [...$parentPath, $val];
            $labels = [...$parentLabels, $node['label']];
            /** @var list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}> $children */
            $children = $node['children'];
            $childIds = array_map(static fn (array $child): string => (string) $child['value'], $children);

            $map[$val] = [
                'value' => $val,
                'label' => $node['label'],
                'disabled' => $node['disabled'],
                'parent' => $parentPath === [] ? null : $parentPath[count($parentPath) - 1],
                'path' => $path,
                'labels' => $labels,
                'children' => $childIds,
            ];

            if ($children !== []) {
                $map += self::flattenTree($children, $path, $labels);
            }
        }

        return $map;
    }

    /**
     * Flatten a mapped tree keyed by serialized full path (`implode("\u{001F}", $path)`),
     * preventing cross-branch value collisions in Cascader.
     *
     * @param  list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}>  $nodes
     * @param  list<string>  $parentPath
     * @param  list<string>  $parentLabels
     * @return array<string, array{key: string, value: string, label: string, disabled: bool, parent: ?string, path: list<string>, labels: list<string>, children: list<string>}>
     */
    public static function flattenTreeByPath(array $nodes, array $parentPath = [], array $parentLabels = []): array
    {
        $map = [];
        $parentKey = $parentPath === [] ? null : implode("\u{001F}", $parentPath);

        foreach ($nodes as $node) {
            $val = (string) $node['value'];
            $path = [...$parentPath, $val];
            $key = implode("\u{001F}", $path);
            $labels = [...$parentLabels, $node['label']];
            /** @var list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}> $children */
            $children = $node['children'];
            $childKeys = array_map(
                static fn (array $child): string => implode("\u{001F}", [...$path, (string) $child['value']]),
                $children,
            );

            $map[$key] = [
                'key' => $key,
                'value' => $val,
                'label' => $node['label'],
                'disabled' => $node['disabled'],
                'parent' => $parentKey,
                'path' => $path,
                'labels' => $labels,
                'children' => $childKeys,
            ];

            if ($children !== []) {
                $map += self::flattenTreeByPath($children, $path, $labels);
            }
        }

        return $map;
    }

    /**
     * Group a mapped tree into depth columns keyed by serialized parent path (for Blade-rendered Cascader).
     *
     * @param  list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}>  $nodes
     * @param  list<string>  $parentPath
     * @param  array<int, array<string, list<array{value: string, label: string, disabled: bool, hasChildren: bool, path: list<string>}>>>  $levels
     * @return array<int, array<string, list<array{value: string, label: string, disabled: bool, hasChildren: bool, path: list<string>}>>>
     */
    public static function treeLevels(array $nodes, int $depth = 0, array $parentPath = [], array &$levels = []): array
    {
        $parentKey = implode("\u{001F}", $parentPath);
        $items = [];

        foreach ($nodes as $node) {
            $val = (string) $node['value'];
            $path = [...$parentPath, $val];
            /** @var list<array{value: string|int, label: string, disabled: bool, children: list<mixed>, raw: mixed}> $children */
            $children = $node['children'];

            $items[] = [
                'value' => $val,
                'label' => $node['label'],
                'disabled' => $node['disabled'],
                'hasChildren' => $children !== [],
                'path' => $path,
            ];

            if ($children !== []) {
                self::treeLevels($children, $depth + 1, $path, $levels);
            }
        }

        if ($items !== []) {
            $levels[$depth][$parentKey] = $items;
        }

        if ($depth === 0) {
            ksort($levels);
        }

        return $levels;
    }

    /**
     * @return array{value: string|int, label: string, disabled: bool, raw: mixed}|null
     */
    private static function mapItem(
        mixed $item,
        mixed $key,
        string $valueKey,
        string $labelKey,
        string $disabledKey,
    ): ?array {
        if ($item instanceof BackedEnum) {
            $label = method_exists($item, 'label') ? (string) $item->label() : $item->name;

            return [
                'value' => $item->value,
                'label' => $label,
                'disabled' => false,
                'raw' => $item,
            ];
        }

        if ($item instanceof UnitEnum) {
            $label = method_exists($item, 'label') ? (string) $item->label() : $item->name;

            return [
                'value' => $item->name,
                'label' => $label,
                'disabled' => false,
                'raw' => $item,
            ];
        }

        if (is_scalar($item)) {
            $value = is_int($key) || is_string($key) ? $key : (string) $item;

            return [
                'value' => $value,
                'label' => (string) $item,
                'disabled' => false,
                'raw' => $item,
            ];
        }

        if (! is_array($item) && ! is_object($item)) {
            return null;
        }

        $value = data_get($item, $valueKey);
        if (! is_string($value) && ! is_int($value)) {
            return null;
        }

        $label = data_get($item, $labelKey);
        $disabled = (bool) data_get($item, $disabledKey, false);

        return [
            'value' => $value,
            'label' => is_scalar($label) ? (string) $label : (string) $value,
            'disabled' => $disabled,
            'raw' => $item,
        ];
    }
}
