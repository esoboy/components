<?php

declare(strict_types=1);

namespace Esoboy\Ui\Tests\Fixtures;

use Esoboy\Ui\Concerns\WithDataTable;
use Livewire\Component;
use Livewire\WithPagination;

/**
 * Concrete fixture used by PHPStan to analyse the `WithDataTable` library trait at Level 8.
 */
final class DataTableComponentStub extends Component
{
    use WithDataTable;
    use WithPagination;

    public string $search = '';

    public ?string $status = null;

    /** @return list<string> */
    protected function filterProperties(): array
    {
        return ['search', 'status'];
    }

    /** @return list<string> */
    protected function collapsedFilterProperties(): array
    {
        return ['status'];
    }

    /** @return list<string> */
    protected function sortableColumns(): array
    {
        return ['name', 'created_at'];
    }

    public function render(): string
    {
        return '<div></div>';
    }
}
