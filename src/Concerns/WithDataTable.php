<?php

declare(strict_types=1);

namespace Esoboy\Ui\Concerns;

use Livewire\Attributes\Computed;

/**
 * Lightweight, Eloquent-agnostic Livewire 4 trait for DataTable state:
 * fail-closed sorting allowlist, filter reset & active counters,
 * per-page validation, deferred selection helpers, opt-in URL state sync,
 * and automatic page reset.
 *
 * Pair explicitly with Livewire's native `WithPagination` (and optionally
 * `WithoutUrlPagination`) when paginating; override `sortableColumns()` to
 * enable sorting and `syncUrlState()` to opt into URL query-string sync.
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
     * Whitelist sortable column keys (fail-closed by default).
     * Override to declare every column permitted for sorting;
     * an empty list disables sorting completely to prevent arbitrary column sorting.
     *
     * @return list<string>
     */
    protected function sortableColumns(): array
    {
        return [];
    }

    /**
     * Opt in to syncing `$sortBy`, `$sortDirection`, and `$perPage` with the URL query string.
     * Disabled by default so embedded tables remain URL-agnostic.
     */
    protected function syncUrlState(): bool
    {
        return false;
    }

    /**
     * Livewire 4 trait query-string hook (merged with the component's own `queryString()`).
     * Override to customize URL aliases (`as`), history mode, or synced keys.
     *
     * @return array<string, array{except?: mixed, history?: bool, keep?: bool, as?: string}>
     */
    public function queryStringWithDataTable(): array
    {
        if (! $this->syncUrlState()) {
            return [];
        }

        return [
            'sortBy' => ['except' => '', 'history' => false],
            'sortDirection' => ['except' => 'asc', 'history' => false],
            'perPage' => ['except' => $this->defaultPerPage(), 'history' => false],
        ];
    }

    /**
     * Paginator query parameter name passed to Livewire's `resetPage()`.
     * Override when rendering multiple paginated tables on the same page.
     */
    protected function pageName(): string
    {
        return 'page';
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

        $this->sanitizeSortState();
    }

    public function sort(string $column): void
    {
        $column = trim($column);
        if ($column === '' || ! in_array($column, $this->sortableColumns(), true)) {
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
                $this->perPage = $this->defaultPerPage();
            } else {
                $this->perPage = max(1, $intValue);
            }

            $this->selectAllMatching = false;
            $this->resetDataTablePage();

            return;
        }

        if ($rootProperty === 'sortBy' || $rootProperty === 'sortDirection') {
            $this->sanitizeSortState();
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
        $column = trim($this->sortBy);

        if ($column !== '' && in_array($column, $this->sortableColumns(), true)) {
            return [$column, $this->sortDirection === 'desc' ? 'desc' : 'asc'];
        }

        return [$default, $defaultDirection === 'desc' ? 'desc' : 'asc'];
    }

    protected function resetDataTablePage(): void
    {
        self::invokeResetPage($this, $this->pageName());
    }

    private function sanitizeSortState(): void
    {
        $column = trim($this->sortBy);

        if ($column === '' || ! in_array($column, $this->sortableColumns(), true)) {
            $this->sortBy = '';
            $this->sortDirection = 'asc';

            return;
        }

        $this->sortBy = $column;
        $this->sortDirection = $this->sortDirection === 'desc' ? 'desc' : 'asc';
    }

    private static function invokeResetPage(object $component, string $pageName): void
    {
        if (method_exists($component, 'resetPage')) {
            $component->resetPage($pageName);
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
