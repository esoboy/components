<?php

declare(strict_types=1);

use Esoboy\Ui\Support\DataMapper;
use Illuminate\Pagination\Cursor;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Blade;
use Livewire\Component;
use Livewire\Livewire;
use Livewire\WithFileUploads;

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
        ->toContain('x-bind:data-open="open ? \'\' : null"')
        ->toContain('x-bind:data-closed="!open ? \'\' : null"')
        ->toContain('x-bind:data-mobile-open="mobileOpen ? \'\' : null"')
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

it('renders Tree, TreeSelect, Cascader, Transfer, and DataTable with unified DataMapper keys', function (): void {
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
    $columns = [
        ['key' => 'name', 'label' => 'Name', 'sortable' => true],
        ['key' => 'role', 'label' => 'Role'],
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
        <x-ui::data-table :columns="$columns" :rows="$rows" searchable selectable column-toggle />
    BLADE, compact('treeNodes', 'transferOptions', 'columns', 'rows'));

    expect($html)
        ->toContain('data-slot="tree"')
        ->toContain('data-slot="tree-select"')
        ->toContain('data-slot="cascader"')
        ->toContain('data-slot="cascader-column"')
        ->toContain('data-slot="cascader-results"')
        ->toContain('data-slot="transfer"')
        ->toContain('data-slot="data-table"')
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
                    <x-ui::data-table wire:model="selectedRows" selectable :columns="[['key' => 'name', 'label' => 'Name']]" :rows="[['id' => '1', 'name' => 'Alice']]" />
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

it('renders redesigned DataTable with Laravel paginators, composable rows/cells, bulkActions, and formatting', function (): void {
    app()->setLocale('en');

    $columns = [
        ['key' => 'name', 'label' => 'Name', 'sortable' => true],
        ['key' => 'amount', 'label' => 'Amount', 'align' => 'right', 'format' => static fn (mixed $v): string => '$'.number_format((float) $v, 2)],
        ['key' => 'status', 'label' => 'Status', 'hideable' => false],
    ];

    $paginator = new LengthAwarePaginator(
        items: [
            ['id' => 1, 'name' => 'Alice', 'amount' => 42.5, 'status' => 'active'],
            ['id' => 2, 'name' => 'Bob', 'amount' => 100, 'status' => 'paused'],
        ],
        total: 40,
        perPage: 2,
        currentPage: 1,
        options: ['path' => '/orders'],
    );

    $auto = Blade::render(
        '<x-ui::data-table :columns="$columns" :rows="$paginator" selectable searchable column-toggle striped loading sort-by="name" sort-direction="desc" />',
        compact('columns', 'paginator'),
    );

    expect($auto)
        ->toContain('data-striped')
        ->toContain('data-loading')
        ->toContain('aria-busy="true"')
        ->toContain('aria-sort="descending"')
        ->toContain('$42.50')
        ->toContain('data-slot="pagination"')
        ->toContain('40 records')
        ->not->toContain('shouldNavigate')
        ->not->toMatch('/\bclass\s*=/');

    $composable = Blade::render(<<<'BLADE'
        <x-ui::data-table :columns="$columns" :rows="$paginator" selectable>
            <x-slot:toolbar>
                <x-ui::button size="sm">Create</x-ui::button>
            </x-slot:toolbar>
            <x-slot:bulkActions>
                <x-ui::button size="xs" status="danger">Delete Selected</x-ui::button>
            </x-slot:bulkActions>
            @foreach ($paginator as $item)
                <x-ui::data-table.row :key="$item['id']" :search-text="$item['name']">
                    <x-ui::data-table.cell column="name">{{ $item['name'] }}</x-ui::data-table.cell>
                    <x-ui::data-table.cell column="amount" align="right">${{ $item['amount'] }}</x-ui::data-table.cell>
                    <x-ui::data-table.cell column="status">
                        <x-ui::badge>{{ $item['status'] }}</x-ui::badge>
                    </x-ui::data-table.cell>
                </x-ui::data-table.row>
            @endforeach
        </x-ui::data-table>
    BLADE, compact('columns', 'paginator'));

    expect($composable)
        ->toContain('data-slot="data-table-bulk-actions"')
        ->toContain('Delete Selected')
        ->toContain('data-slot="data-table-row"')
        ->toContain('data-row-key="1"')
        ->toContain('data-slot="badge"')
        ->not->toMatch('/\bclass\s*=/');

    $cursor = new CursorPaginator(
        items: [['id' => 1, 'name' => 'Alice', 'amount' => 10, 'status' => 'ok'], ['id' => 2, 'name' => 'Bob', 'amount' => 20, 'status' => 'ok'], ['id' => 3, 'name' => 'Cara', 'amount' => 30, 'status' => 'ok']],
        perPage: 2,
        cursor: new Cursor(['id' => 0], true),
        options: ['path' => '/cursor-orders', 'parameters' => ['id']],
    );
    $cursorHtml = Blade::render('<x-ui::data-table :columns="$columns" :rows="$cursor" livewire />', compact('columns', 'cursor'));
    expect($cursorHtml)
        ->toContain('data-slot="pagination"')
        ->toContain('setPage(')
        ->not->toMatch('/\bclass\s*=/');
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
