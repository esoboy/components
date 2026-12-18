<?php

declare(strict_types=1);

use Esoboy\Ui\Concerns\WithDataTable;
use Esoboy\Ui\Support\DataMapper;
use Illuminate\Pagination\Cursor;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Blade;
use Livewire\Attributes\Computed;
use Livewire\Component;
use Livewire\Livewire;
use Livewire\WithFileUploads;
use Livewire\WithPagination;

it('sends the tree index as an object for consecutive numeric IDs and keeps the full PHP paths', function (): void {
    $options = [['value' => 0, 'label' => 'Root', 'children' => [
        ['value' => 1, 'label' => 'Leaf', 'disabled' => true],
    ]]];
    $html = Blade::render(<<<'BLADE'
        <x-ui::tree :options="$options" />
        <x-ui::tree-select :options="$options" />
    BLADE, compact('options'));

    preg_match_all('/<script type="application\/json" x-ref="optionsData">(.*?)<\/script>/s', $html, $matches);
    expect($matches[1])->toHaveCount(2);
    foreach ($matches[1] as $json) {
        $nodes = json_decode($json, false, flags: JSON_THROW_ON_ERROR);
        expect($nodes)->toBeInstanceOf(stdClass::class)
            ->and($nodes->{'0'}->children)->toBe(['1'])
            ->and((array) $nodes->{'1'})->toEqual([
                'label' => 'Leaf', 'disabled' => true, 'parent' => '0', 'children' => [],
            ]);
    }

    $flat = DataMapper::flattenTree(DataMapper::tree($options));
    expect($flat[1]['path'])->toBe(['0', '1'])
        ->and($flat[1]['labels'])->toBe(['Root', 'Leaf']);
});

it('renders Sidebar, Resizable, Carousel, Steps, Timeline, and Mentions without default class attributes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::sidebar.provider collapsible="icon">
            <x-ui::sidebar>
                <x-ui::sidebar.header>Brand</x-ui::sidebar.header>
                <x-ui::sidebar.content>
                    <x-ui::sidebar.group>
                        <x-ui::sidebar.group-label>Main</x-ui::sidebar.group-label>
                        <x-ui::sidebar.menu>
                            <x-ui::sidebar.menu-item>
                                <x-ui::sidebar.menu-button href="/dashboard" active wire:navigate>Dashboard</x-ui::sidebar.menu-button>
                                <x-ui::sidebar.menu-badge>4</x-ui::sidebar.menu-badge>
                            </x-ui::sidebar.menu-item>
                        </x-ui::sidebar.menu>
                    </x-ui::sidebar.group>
                </x-ui::sidebar.content>
                <x-ui::sidebar.rail />
            </x-ui::sidebar>
            <x-ui::sidebar.inset>
                <x-ui::sidebar.trigger />
            </x-ui::sidebar.inset>
        </x-ui::sidebar.provider>

        <x-ui::resizable.group direction="horizontal">
            <x-ui::resizable.panel :default-size="40">Left</x-ui::resizable.panel>
            <x-ui::resizable.handle with-handle />
            <x-ui::resizable.panel :default-size="60">Right</x-ui::resizable.panel>
        </x-ui::resizable.group>

        <x-ui::carousel loop>
            <x-ui::carousel.content>
                <x-ui::carousel.item>Slide A</x-ui::carousel.item>
                <x-ui::carousel.item>Slide B</x-ui::carousel.item>
            </x-ui::carousel.content>
            <x-ui::carousel.previous />
            <x-ui::carousel.next />
            <x-ui::carousel.dots :count="2" />
        </x-ui::carousel>

        <x-ui::steps :current="2">
            <x-ui::steps.item :step="1" href="/step-1" wire:navigate>
                <x-ui::steps.title>Account</x-ui::steps.title>
                <x-ui::steps.description>Completed step</x-ui::steps.description>
            </x-ui::steps.item>
            <x-ui::steps.item :step="2" wire:click="goTo(2)">
                <x-ui::steps.title>Profile</x-ui::steps.title>
            </x-ui::steps.item>
            <x-ui::steps.item :step="3" state="error">
                <x-ui::steps.title>Billing</x-ui::steps.title>
            </x-ui::steps.item>
        </x-ui::steps>

        <x-ui::timeline>
            <x-ui::timeline.item status="success">
                <x-ui::timeline.indicator />
                <x-ui::timeline.content>
                    <x-ui::timeline.title>Deployed</x-ui::timeline.title>
                    <x-ui::timeline.time>10:00</x-ui::timeline.time>
                    <x-ui::timeline.description>v2.0.0 live</x-ui::timeline.description>
                </x-ui::timeline.content>
            </x-ui::timeline.item>
        </x-ui::timeline>

        <x-ui::mentions wire:model="comment" placeholder="Type @">
            <x-ui::mentions.item value="alice" label="Alice">Alice</x-ui::mentions.item>
            <x-ui::mentions.item value="bob" label="Bob">Bob</x-ui::mentions.item>
        </x-ui::mentions>
    BLADE);

    expect($html)
        ->toContain('data-slot="sidebar-provider"')
        ->toContain('x-bind:data-open="sidebarOpen ? \'\' : null"')
        ->toContain('x-bind:data-closed="!sidebarOpen ? \'\' : null"')
        ->toContain('x-bind:data-mobile-open="sidebarMobileOpen ? \'\' : null"')
        ->toContain('href="/dashboard"')
        ->toContain('wire:navigate')
        ->toContain('data-slot="resizable-group"')
        ->toContain('data-slot="resizable-grip"')
        ->toContain('data-slot="carousel"')
        ->toContain('data-slot="carousel-dot"')
        ->toContain('data-slot="steps-item"')
        ->toContain('data-state="complete"')
        ->toContain('data-state="error"')
        ->toContain('x-on:keydown.enter.prevent')
        ->toContain('x-on:keydown.space.prevent')
        ->not->toContain('data-status="complete"')
        ->not->toContain('data-status="error"')
        ->toContain('data-slot="timeline-item"')
        ->toContain('data-slot="mentions"')
        ->toContain('data-slot="mentions-item"')
        ->not->toMatch('/\bclass\s*=/');
});

it('renders Tree, TreeSelect, Cascader, Transfer, and composable DataTable with zero class attributes', function (): void {
    $treeNodes = [
        [
            'code' => 'cn',
            'title' => 'China',
            'items' => [
                ['code' => 'zj', 'title' => 'Zhejiang', 'items' => [['code' => 'hz', 'title' => 'Hangzhou']]],
                ['code' => 'sh', 'title' => 'Shanghai'],
            ],
        ],
    ];
    $transferOptions = [
        ['uid' => 'r1', 'title' => 'Read'],
        ['uid' => 'w1', 'title' => 'Write'],
        ['uid' => 'a1', 'title' => 'Admin', 'locked' => true],
    ];
    $rows = [
        ['id' => 1, 'name' => 'Alice', 'role' => 'Admin'],
        ['id' => 2, 'name' => 'Bob', 'role' => 'Editor'],
    ];

    $mappedTree = DataMapper::tree($treeNodes, 'code', 'title', 'items');
    expect(DataMapper::flattenTree($mappedTree)['hz']['labels'])->toBe(['China', 'Zhejiang', 'Hangzhou']);
    expect(array_keys(DataMapper::treeLevels($mappedTree)))->toBe([0, 1, 2]);

    $html = Blade::render(<<<'BLADE'
        <x-ui::tree :options="$treeNodes" option-value="code" option-label="title" option-children="items" name="dept" checkable searchable />
        <x-ui::tree-select :options="$treeNodes" option-value="code" option-label="title" option-children="items" name="region" clearable searchable />
        <x-ui::cascader :options="$treeNodes" option-value="code" option-label="title" option-children="items" name="location" searchable clearable />
        <x-ui::transfer :options="$transferOptions" option-value="uid" option-label="title" option-disabled="locked" name="perms" searchable />
        <x-ui::data-table>
            <x-ui::data-table.toolbar>
                <x-slot:end>
                    <x-ui::data-table.column-toggle />
                </x-slot:end>
            </x-ui::data-table.toolbar>
            <x-ui::data-table.table>
                <x-ui::data-table.columns>
                    <x-ui::data-table.column-select />
                    <x-ui::data-table.column name="name" sortable>Name</x-ui::data-table.column>
                    <x-ui::data-table.column name="role" hideable>Role</x-ui::data-table.column>
                </x-ui::data-table.columns>
                <x-ui::data-table.rows>
                    @foreach ($rows as $row)
                        <x-ui::data-table.row :key="$row['id']">
                            <x-ui::data-table.cell-select :value="$row['id']" />
                            <x-ui::data-table.cell name="name">{{ $row['name'] }}</x-ui::data-table.cell>
                            <x-ui::data-table.cell name="role">{{ $row['role'] }}</x-ui::data-table.cell>
                        </x-ui::data-table.row>
                    @endforeach
                </x-ui::data-table.rows>
            </x-ui::data-table.table>
        </x-ui::data-table>
    BLADE, compact('treeNodes', 'transferOptions', 'rows'));

    expect($html)
        ->toContain('data-slot="tree"')
        ->toContain('data-slot="tree-select"')
        ->toContain('data-slot="cascader"')
        ->toContain('data-slot="cascader-column"')
        ->toContain('data-slot="cascader-results"')
        ->toContain('data-slot="transfer"')
        ->toContain('data-slot="data-table"')
        ->toContain('data-slot="data-table-column-toggle"')
        ->toContain('data-column-select')
        ->toContain('data-slot="search-box"')
        ->toContain('data-slot="search-clear"')
        ->toContain('data-slot="search-empty"')
        ->toContain('Hangzhou')
        ->toContain('Alice')
        ->not->toContain('type="hidden"')
        ->not->toMatch('/\bclass\s*=/');
});

it('binds Batch 4 controls natively with Livewire 4 wire:model and Field validation errors', function (): void {
    $component = new class extends Component
    {
        public string $comment = '';

        public string $region = '';

        /** @var list<string> */
        public array $location = [];

        /** @var list<string> */
        public array $perms = ['r1'];

        /** @var list<string> */
        public array $selectedRows = [];

        public function save(): void
        {
            $this->validate([
                'region' => 'required',
                'location' => 'required|array|min:1',
            ]);
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::field name="comment">
                        <x-ui::mentions wire:model="comment">
                            <x-ui::mentions.item value="alice">Alice</x-ui::mentions.item>
                        </x-ui::mentions>
                    </x-ui::field>
                    <x-ui::field name="region">
                        <x-ui::tree-select wire:model="region" :options="[['value' => 'hz', 'label' => 'Hangzhou']]" />
                        <x-ui::field.error />
                    </x-ui::field>
                    <x-ui::field name="location">
                        <x-ui::cascader wire:model="location" :options="[['value' => 'cn', 'label' => 'China']]" />
                        <x-ui::field.error />
                    </x-ui::field>
                    <x-ui::transfer wire:model="perms" :options="[['value' => 'r1', 'label' => 'Read'], ['value' => 'w1', 'label' => 'Write']]" />
                    <x-ui::data-table wire:model="selectedRows">
                        <x-ui::data-table.table>
                            <x-ui::data-table.columns>
                                <x-ui::data-table.column-select />
                                <x-ui::data-table.column name="name">Name</x-ui::data-table.column>
                            </x-ui::data-table.columns>
                            <x-ui::data-table.rows>
                                <x-ui::data-table.row key="1">
                                    <x-ui::data-table.cell-select value="1" />
                                    <x-ui::data-table.cell name="name">Alice</x-ui::data-table.cell>
                                </x-ui::data-table.row>
                            </x-ui::data-table.rows>
                        </x-ui::data-table.table>
                    </x-ui::data-table>
                </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->call('save')
        ->assertHasErrors(['region', 'location'])
        ->assertSeeHtml('data-slot="tree-select"')
        ->assertSeeHtml('data-invalid')
        ->assertSeeHtml('data-slot="cascader"')
        ->assertSeeHtml('data-slot="field-error"');
});

it('renders redesigned Livewire-first DataTable with collapsible filters, floating selection-bar, footer trio, skeleton, and paginators', function (): void {
    app()->setLocale('en');

    $paginator = new LengthAwarePaginator(
        items: [
            ['id' => 1, 'name' => 'Alice', 'amount' => 42.5, 'status' => 'active'],
            ['id' => 2, 'name' => 'Bob', 'amount' => 100, 'status' => 'paused'],
        ],
        total: 40,
        perPage: 15,
        currentPage: 1,
        options: ['path' => '/orders'],
    );

    $html = Blade::render(<<<'BLADE'
        <x-ui::data-table wire:model="selected" persist="orders-table" striped sticky-header loading>
            <x-ui::data-table.filters
                :collapsible="true"
                :default-collapsed="true"
                :clearable="true"
                :active-count="0"
                :collapsed-active-count="2"
            >
                <x-slot:primary>
                    <x-ui::input wire:model.live="search" size="sm" placeholder="Search orders" />
                </x-slot:primary>
                <x-slot:toolbar>
                    <x-ui::data-table.column-toggle />
                    <x-ui::button size="sm">Create</x-ui::button>
                </x-slot:toolbar>
                <x-slot:collapsed>
                    <x-ui::select wire:model.live="status" size="sm" placeholder="Status">
                        <x-ui::select.option value="active">Active</x-ui::select.option>
                    </x-ui::select>
                </x-slot:collapsed>
            </x-ui::data-table.filters>

            <x-ui::data-table.table>
                <x-ui::data-table.columns>
                    <x-ui::data-table.column-select pin="start" />
                    <x-ui::data-table.column name="name" sortable :sorted="true" direction="desc" wire:click="sort('name')" pin="start">Name</x-ui::data-table.column>
                    <x-ui::data-table.column name="amount" align="right" hideable width="140px">Amount</x-ui::data-table.column>
                    <x-ui::data-table.column name="status" hideable hidden>Status</x-ui::data-table.column>
                </x-ui::data-table.columns>
                <x-ui::data-table.rows>
                    @foreach ($paginator as $item)
                        <x-ui::data-table.row :key="$item['id']" href="/orders/{{ $item['id'] }}" wire:navigate>
                            <x-ui::data-table.cell-select :value="$item['id']" pin="start" />
                            <x-ui::data-table.cell name="name" pin="start">{{ $item['name'] }}</x-ui::data-table.cell>
                            <x-ui::data-table.cell name="amount" align="right" numeric>${{ number_format((float) $item['amount'], 2) }}</x-ui::data-table.cell>
                            <x-ui::data-table.cell name="status">
                                <x-ui::badge>{{ $item['status'] }}</x-ui::badge>
                            </x-ui::data-table.cell>
                        </x-ui::data-table.row>
                    @endforeach
                </x-ui::data-table.rows>
            </x-ui::data-table.table>

            <x-ui::data-table.selection-bar variant="default" select-all-action="selectAll" :total="40">
                <x-ui::button size="xs" status="danger" wire:click="deleteSelected">Delete Selected</x-ui::button>
            </x-ui::data-table.selection-bar>

            <x-ui::data-table.footer :paginator="$paginator" :livewire="true">
                <x-ui::data-table.count />
                <x-ui::data-table.page-rows wire:model.live="perPage" :options="[15, 25, 50]" />
                <x-ui::data-table.pagination jumpable />
            </x-ui::data-table.footer>
        </x-ui::data-table>
    BLADE, compact('paginator'));

    expect($html)
        ->toContain('data-slot="data-table"')
        ->toContain('data-striped')
        ->toContain('data-sticky-header')
        ->toContain('data-loading')
        ->toContain('aria-busy="true"')
        ->toContain('data-slot="data-table-filters"')
        ->not->toMatch('/<div[^>]*data-slot="data-table-filters"[^>]*data-variant=/')
        ->toContain('data-slot="data-table-filters-toolbar"')
        ->toContain('x-collapse')
        ->toContain('data-filter-clear')
        ->toContain('disabled')
        ->toContain('data-filter-toggle')
        ->toContain('data-slot="data-table-filters-badge"')
        ->toContain('aria-sort="descending"')
        ->toContain('wire:click="sort(\'name\')"')
        ->toContain('data-column-select')
        ->toContain('data-pin="start"')
        ->toContain('data-hideable')
        ->toContain('data-default-hidden')
        ->toContain('data-column-hidden')
        ->toContain('data-numeric')
        ->toContain('$42.50')
        ->toContain('data-slot="data-table-selection-anchor"')
        ->toContain('data-slot="data-table-selection-bar"')
        ->toContain('data-selection-all')
        ->toContain('wire:click="selectAll"')
        ->toContain('>Select all</button>')
        ->toContain('data-selection-clear')
        ->toContain('data-slot="data-table-selection-divider"')
        ->toContain('Delete Selected')
        ->toContain('data-slot="data-table-footer"')
        ->toContain('data-slot="data-table-count"')
        ->toContain('Showing 1–2 of 40')
        ->toContain('data-slot="data-table-page-rows"')
        ->toContain('Rows per page')
        ->toContain('data-slot="data-table-pagination"')
        ->toContain('data-slot="pagination"')
        ->not->toContain('data-slot="data-table-progress"')
        ->not->toContain('data-position="fixed"')
        ->not->toMatch('/\bclass\s*=/');

    // Non-collapsible filters, empty-slot selection bar (no divider rendered), skeleton, empty, and cursor paginator
    $cursor = new CursorPaginator(
        items: [['id' => 1, 'name' => 'Alice'], ['id' => 2, 'name' => 'Bob'], ['id' => 3, 'name' => 'Cara']],
        perPage: 2,
        cursor: new Cursor(['id' => 0], true),
        options: ['path' => '/cursor-orders', 'parameters' => ['id']],
    );

    $variantsHtml = Blade::render(<<<'BLADE'
        <x-ui::data-table>
            <x-ui::data-table.filters :collapsible="false" :clearable="true" :active-count="1">
                <x-slot:primary><x-ui::input size="sm" /></x-slot:primary>
                <x-slot:collapsed><x-ui::input size="sm" /></x-slot:collapsed>
            </x-ui::data-table.filters>
            <x-ui::data-table.table>
                <x-ui::data-table.rows>
                    <x-ui::data-table.skeleton :rows="2" :columns="3" selectable />
                    <x-ui::data-table.empty>Nothing found</x-ui::data-table.empty>
                </x-ui::data-table.rows>
            </x-ui::data-table.table>
            <x-ui::data-table.selection-bar variant="inverted" />
            <x-ui::data-table.footer :paginator="$cursor" :livewire="true">
                <x-ui::data-table.count format="total" />
                <x-ui::data-table.pagination />
            </x-ui::data-table.footer>
        </x-ui::data-table>
    BLADE, compact('cursor'));

    expect($variantsHtml)
        ->not->toContain('data-filter-toggle')
        ->toContain('data-slot="data-table-filters-collapsed" data-open')
        ->toContain('data-slot="skeleton"')
        ->toContain('data-table-skeleton="box"')
        ->toContain('data-slot="data-table-empty"')
        ->toContain('Nothing found')
        ->toContain('data-variant="inverted"')
        ->toContain('data-selection-all')
        ->toContain('>Select all on this page</button>')
        ->not->toContain('data-slot="data-table-count"')
        ->toContain('data-selection-clear')
        ->not->toContain('data-slot="data-table-selection-divider"')
        ->not->toContain('data-slot="data-table-selection-actions"')
        ->toContain('setPage(')
        ->not->toMatch('/\bclass\s*=/');
});

it('places the selection badge at the translated count and distinguishes page and cross-page actions', function (): void {
    $template = <<<'BLADE'
        <x-ui::data-table>
            <x-ui::data-table.column-select />
            <x-ui::data-table.cell-select value="A-42" />
            <x-ui::data-table.selection-bar />
        </x-ui::data-table>
    BLADE;

    app()->setLocale('zh_CN');
    $badge = preg_quote('<span data-slot="data-table-selection-badge" x-text="selected.length"></span>', '~');
    $zh = Blade::render($template);
    expect($zh)
        ->toMatch('~<span>已选</span>\s*'.$badge.'\s*<span>项</span>~')
        ->toContain('aria-label="选择行 A-42"')
        ->toContain('aria-label="全选本页"')
        ->toContain('>全选本页</button>')
        ->not->toContain('selectedTemplate', ':count');
    expect(Blade::render('<x-ui::data-table.selection-bar select-all-action="selectMatching" />'))
        ->toContain('>全部选择</button>');

    app()->setLocale('en');
    expect(Blade::render($template))
        ->toMatch('~data-slot="data-table-selection-count">\s*'.$badge.'\s*<span>selected</span>~');

    app('translator')->addLines(['ui.selected_count' => 'Selected <rows> :count'], 'en', 'ui');
    expect(Blade::render($template))
        ->toMatch('~<span>Selected &lt;rows&gt;</span>\s*'.$badge.'\s*</div>~');
});

it('hides unknown totals without suppressing explicit totals or custom DataTable counts', function (): void {
    $page = new Paginator(items: [1, 2, 3], perPage: 2, currentPage: 1);
    $render = static fn (string $count): string => Blade::render(
        '<x-ui::data-table.footer :paginator="$page">'.$count.'</x-ui::data-table.footer>',
        ['page' => $page],
    );

    app()->setLocale('zh_CN');
    expect($render('<x-ui::data-table.count />'))->not->toContain('data-slot="data-table-count"')
        ->and($render('<x-ui::data-table.count :total="8" />'))->toContain('共 8 条')
        ->and($render('<x-ui::data-table.count>本页 2 条</x-ui::data-table.count>'))->toContain('本页 2 条');

    app()->setLocale('en');
    expect(Blade::render('<x-ui::data-table.count :total="1" :from="1" :to="1" />'))
        ->toContain('Showing 1–1 of 1')
        ->not->toContain('results');
});

it('integrates WithDataTable trait with Livewire 4 sorting allowlist, active filter counts, resetFilters, perPage validation, and selection', function (): void {
    $component = new class extends Component
    {
        use WithDataTable;
        use WithPagination;

        public string $search = '';

        public ?string $status = null;

        public ?string $role = null;

        /** @return list<string> */
        protected function filterProperties(): array
        {
            return ['search', 'status', 'role'];
        }

        /** @return list<string> */
        protected function collapsedFilterProperties(): array
        {
            return ['role'];
        }

        /** @return list<string> */
        protected function sortableColumns(): array
        {
            return ['name', 'amount'];
        }

        /** @return array{0: string, 1: 'asc'|'desc'} */
        #[Computed]
        public function currentSort(): array
        {
            return $this->resolveSort(default: 'name', defaultDirection: 'asc');
        }

        public function render(): string
        {
            return <<<'BLADE'
                <x-ui::data-table wire:model="selected">
                    <x-ui::data-table.filters
                        collapsible
                        default-collapsed
                        clearable
                        :active-count="$this->activeFilterCount"
                        :collapsed-active-count="$this->collapsedFilterCount"
                    >
                        <x-slot:primary>
                            <x-ui::input wire:model.live="search" size="sm" />
                        </x-slot:primary>
                        <x-slot:collapsed>
                            <x-ui::input wire:model.live="role" size="sm" />
                        </x-slot:collapsed>
                    </x-ui::data-table.filters>
                    <span data-test-sort="{{ $this->currentSort[0] }}:{{ $this->currentSort[1] }}"></span>
                    <span data-test-counts="{{ $this->activeFilterCount }}/{{ $this->collapsedFilterCount }}"></span>
                </x-ui::data-table>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->assertSeeHtml('data-test-sort="name:asc"')
        ->assertSeeHtml('data-test-counts="0/0"')
        ->call('sort', 'amount')
        ->assertSet('sortBy', 'amount')
        ->assertSet('sortDirection', 'asc')
        ->assertSeeHtml('data-test-sort="amount:asc"')
        ->call('sort', 'amount')
        ->assertSet('sortDirection', 'desc')
        ->assertSeeHtml('data-test-sort="amount:desc"')
        // Third click cycles back to unsorted (restoring default sort)
        ->call('sort', 'amount')
        ->assertSet('sortBy', '')
        ->assertSet('sortDirection', 'asc')
        ->assertSeeHtml('data-test-sort="name:asc"')
        // Disallowed column is safely ignored
        ->call('sort', 'malicious_sql_column')
        ->assertSet('sortBy', '')
        // Active & collapsed filter counts update accurately
        ->set('search', 'alice')
        ->set('role', 'admin')
        ->assertSeeHtml('data-test-counts="2/1"')
        ->set('selected', ['1', '2'])
        ->set('perPage', 50)
        ->assertSet('perPage', 50)
        // Out-of-whitelist perPage resets to first allowed option
        ->set('perPage', 9999)
        ->assertSet('perPage', 15)
        // resetFilters clears filter properties and selection
        ->call('resetFilters')
        ->assertSet('search', '')
        ->assertSet('role', null)
        ->assertSet('selected', [])
        ->assertSeeHtml('data-test-counts="0/0"');
});

it('only shows FileUpload hints for active constraints or explicit text', function (): void {
    $default = Blade::render('<x-ui::file-upload :max-files="1" />');
    expect($default)
        ->toContain('Click to upload or drag and drop')
        ->toContain('File limit: :max')
        ->not->toContain('data-slot="file-upload-hint"');
    expect(Blade::render('<x-ui::file-upload multiple accept=".png" max-size="2MB" :max-files="1" />'))
        ->toContain('data-slot="file-upload-hint">.png · ≤ 2 MB · ≤ 1</div>');
    expect(Blade::render('<x-ui::file-upload accept=".png" hint="" />'))
        ->not->toContain('data-slot="file-upload-hint"');

    app()->setLocale('zh_CN');
    expect(Blade::render('<x-ui::file-upload />'))
        ->toContain('点击选择或拖拽文件到此处')
        ->not->toContain('data-slot="file-upload-hint"');
    expect(Blade::render('<x-ui::file-upload accept=".png" hint="请提供原图" />'))
        ->toContain('data-slot="file-upload-hint">请提供原图</div>');
});

it('renders FileUpload for Livewire 4 WithFileUploads with progress-track and zero class attributes', function (): void {
    $standalone = Blade::render(<<<'BLADE'
        <x-ui::field name="attachments" required>
            <x-ui::field.label>Attachments</x-ui::field.label>
            <x-ui::file-upload wire:model="attachments" multiple accept="image/*,.pdf" max-size="5MB" :max-files="3" />
            <x-ui::field.error />
        </x-ui::field>
    BLADE);

    expect($standalone)
        ->toContain('data-slot="file-upload"')
        ->toContain('x-data="uiFileUpload(')
        ->toContain('wire:model="attachments"')
        ->toContain('accept="image/*,.pdf"')
        ->toContain('data-slot="progress-track"')
        ->toContain('data-slot="progress-indicator"')
        ->toContain('data-required')
        ->toContain('aria-required="true"')
        ->toContain('5 MB')
        ->not->toContain('type="hidden"')
        ->not->toMatch('/<input[^>]*type="file"[^>]*\brequired\b/')
        ->not->toMatch('/\bclass\s*=/');

    $component = new class extends Component
    {
        use WithFileUploads;

        public mixed $avatar = null;

        public function save(): void
        {
            $this->validate(['avatar' => 'required']);
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::field name="avatar" required>
                        <x-ui::field.label>Avatar</x-ui::field.label>
                        <x-ui::file-upload wire:model="avatar" accept="image/*" max-size="2MB" />
                        <x-ui::field.error />
                    </x-ui::field>
                </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->call('save')
        ->assertHasErrors(['avatar'])
        ->assertSeeHtml('data-slot="file-upload"')
        ->assertSeeHtml('wire:model="avatar"')
        ->assertSeeHtml('livewire-upload-progress')
        ->assertSeeHtml('data-invalid');
});
