<?php

declare(strict_types=1);

namespace Esoboy\Ui\Concerns;

use Livewire\Attributes\Computed;

/**
 * Lightweight, Eloquent-agnostic Livewire 4 trait for DataTable state:
 * sorting (with allow-list validation), filter reset & active counters,
 * per-page validation, deferred selection helpers, and automatic page reset.
 */
trait WithDataTable
{
    public string $sortBy = '';

    public string $sortDirection = 'asc';

    public int $perPage = 0;

    /** @var list<string> */
    public array $selected = [];

    public bool $selectAllMatching = false;

    /**
     * Declare Livewire property names considered table filters.
     * Changing any of them resets pagination; resetFilters() resets them all.
     *
     * @return list<string>
     */
    protected function filterProperties(): array
    {
        return [];
    }

    /**
     * Optionally declare the subset of filter properties inside the collapsed slot
     * so `collapsedFilterCount` can badge the toggle button when collapsed.
     *
     * @return list<string>
     */
    protected function collapsedFilterProperties(): array
    {
        return [];
    }

    /**
     * Optionally whitelist sortable column keys to guard against arbitrary sort columns.
     * An empty list permits any non-empty column key.
     *
     * @return list<string>
     */
    protected function sortableColumns(): array
    {
        return [];
    }

    /**
     * Allowed page-size choices for `<x-ui::data-table.page-rows>`.
     *
     * @return list<int>
     */
    public function perPageOptions(): array
    {
        return [15, 25, 50, 100];
    }

    /**
     * Default page size initialized on Livewire mount (avoids PHP trait property conflict).
     */
    protected function defaultPerPage(): int
    {
        $options = $this->perPageOptions();

        return $options[0] ?? 15;
    }

    public function mountWithDataTable(): void
    {
        $allowed = $this->perPageOptions();

        if ($this->perPage <= 0 || ($allowed !== [] && ! in_array($this->perPage, $allowed, true))) {
            $this->perPage = $this->defaultPerPage();
        }
    }

    public function sort(string $column): void
    {
        $column = trim($column);
        if ($column === '') {
            return;
        }

        $allowed = $this->sortableColumns();
        if ($allowed !== [] && ! in_array($column, $allowed, true)) {
            return;
        }

        if ($this->sortBy === $column) {
            if ($this->sortDirection === 'asc') {
                $this->sortDirection = 'desc';
            } else {
                $this->sortBy = '';
                $this->sortDirection = 'asc';
            }
        } else {
            $this->sortBy = $column;
            $this->sortDirection = 'asc';
        }

        $this->resetDataTablePage();
    }

    public function resetFilters(): void
    {
        $properties = $this->filterProperties();
        if ($properties !== []) {
            $this->reset($properties);
        }

        $this->clearSelection();
        $this->resetDataTablePage();
    }

    public function clearSelection(): void
    {
        $this->selected = [];
        $this->selectAllMatching = false;
    }

    public function updatedWithDataTable(string $property, mixed $value): void
    {
        $rootProperty = explode('.', $property, 2)[0];

        if ($rootProperty === 'perPage') {
            $intValue = is_numeric($value) ? (int) $value : 0;
            $allowed = $this->perPageOptions();

            if ($allowed !== [] && ! in_array($intValue, $allowed, true)) {
                $this->perPage = $allowed[0];
            } else {
                $this->perPage = max(1, $intValue);
            }

            $this->selectAllMatching = false;
            $this->resetDataTablePage();

            return;
        }

        if ($rootProperty === 'selected') {
            $normalized = [];
            foreach ($this->selected as $item) {
                $str = trim((string) $item);
                if ($str !== '' && ! in_array($str, $normalized, true)) {
                    $normalized[] = $str;
                }
            }

            $this->selected = $normalized;

            if ($this->selected === []) {
                $this->selectAllMatching = false;
            }
        }
    }

    public function updatingWithDataTable(string $property): void
    {
        $rootProperty = explode('.', $property, 2)[0];

        if (in_array($rootProperty, $this->filterProperties(), true)) {
            $this->selectAllMatching = false;
            $this->resetDataTablePage();
        }
    }

    #[Computed]
    public function activeFilterCount(): int
    {
        return $this->countActiveFilters($this->filterProperties());
    }

    #[Computed]
    public function collapsedFilterCount(): int
    {
        return $this->countActiveFilters($this->collapsedFilterProperties());
    }

    #[Computed]
    public function hasActiveFilters(): bool
    {
        return $this->countActiveFilters($this->filterProperties()) > 0;
    }

    /**
     * Resolve a safe `[column, direction]` tuple against `sortableColumns()`.
     *
     * @return array{0: string, 1: 'asc'|'desc'}
     */
    protected function resolveSort(string $default = 'id', string $defaultDirection = 'asc'): array
    {
        $allowed = $this->sortableColumns();
        $isAllowed = $this->sortBy !== ''
            && ($allowed === [] || in_array($this->sortBy, $allowed, true));

        if ($isAllowed) {
            return [$this->sortBy, $this->sortDirection === 'desc' ? 'desc' : 'asc'];
        }

        return [$default, $defaultDirection === 'desc' ? 'desc' : 'asc'];
    }

    protected function resetDataTablePage(): void
    {
        self::invokeResetPage($this);
    }

    private static function invokeResetPage(object $component): void
    {
        if (method_exists($component, 'resetPage')) {
            $component->resetPage();
        }
    }

    /**
     * @param  list<string>  $properties
     */
    private function countActiveFilters(array $properties): int
    {
        $count = 0;

        foreach ($properties as $property) {
            if (property_exists($this, $property) && $this->isFilterValueActive($this->{$property})) {
                $count++;
            }
        }

        return $count;
    }

    private function isFilterValueActive(mixed $value): bool
    {
        if ($value === null) {
            return false;
        }

        if (is_string($value)) {
            return trim($value) !== '';
        }

        if (is_bool($value)) {
            return $value;
        }

        if (is_array($value)) {
            foreach ($value as $item) {
                if ($this->isFilterValueActive($item)) {
                    return true;
                }
            }

            return false;
        }

        return true;
    }
}
