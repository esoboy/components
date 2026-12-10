<?php

declare(strict_types=1);

use Illuminate\Pagination\Cursor;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\View;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use Livewire\Component;
use Livewire\Livewire;

it('renders Group 1A primitives and buttons without default class attributes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::icon name="check" size="xl" />
        <x-ui::spinner size="sm" status="info" />
        <x-ui::skeleton />
        <x-ui::separator>OR</x-ui::separator>
        <x-ui::kbd.group><x-ui::kbd>⌘</x-ui::kbd><x-ui::kbd>K</x-ui::kbd></x-ui::kbd.group>
        <x-ui::label for="u" required>Username</x-ui::label>
        <x-ui::text size="lg" status="success" href="/ok" wire:navigate>Saved</x-ui::text>
        <x-ui::heading :level="1">Dashboard</x-ui::heading>
        <x-ui::badge variant="outline" status="warning" size="sm">Pending</x-ui::badge>
        <x-ui::button variant="secondary" status="danger" size="lg">Delete</x-ui::button>
        <x-ui::button href="/settings" wire:navigate>Settings</x-ui::button>
        <x-ui::button-group>
            <x-ui::button variant="outline">Prev</x-ui::button>
            <x-ui::button-group.separator />
            <x-ui::button-group.text>Page 1</x-ui::button-group.text>
            <x-ui::button variant="outline">Next</x-ui::button>
        </x-ui::button-group>
    BLADE);

    expect($html)
        ->toContain('data-slot="icon"')
        ->toContain('data-size="xl"')
        ->toContain('data-slot="spinner"')
        ->toContain('data-status="info"')
        ->toContain('data-slot="skeleton"')
        ->toContain('data-slot="separator-content"')
        ->toContain('data-slot="kbd-group"')
        ->toContain('data-slot="label-required"')
        ->toContain('<a ')
        ->toContain('href="/ok"')
        ->toContain('wire:navigate')
        ->toContain('<h1 ')
        ->toContain('data-size="3xl"')
        ->toContain('data-slot="badge"')
        ->toContain('data-status="warning"')
        ->toContain('data-slot="button"')
        ->toContain('data-variant="secondary"')
        ->toContain('data-status="danger"')
        ->toContain('href="/settings"')
        ->toContain('data-slot="button-group"')
        ->not->toContain('class=');
});

it('renders explicit button loading only when opted in for Livewire actions and submit buttons', function (): void {
    $plain = Blade::render('<x-ui::button>Save</x-ui::button>');
    expect($plain)->not->toContain('data-slot="button-spinner"')->not->toContain('wire:loading');

    $wire = Blade::render('<x-ui::button wire:click="save(1)" loading>Save</x-ui::button>');
    expect($wire)
        ->toContain('wire:loading.attr="disabled"')
        ->toContain('wire:target="save"')
        ->toContain('data-slot="button-spinner"');

    $form = Blade::render('<x-ui::button type="submit" loading>Submit</x-ui::button>');
    expect($form)
        ->toContain('wire:loading.attr="disabled"')
        ->toContain('data-slot="button-spinner"')
        ->not->toContain('uiButtonLoading');

    $static = Blade::render('<x-ui::button :loading="true">Busy</x-ui::button>');
    expect($static)
        ->toContain('disabled')
        ->toContain('data-loading')
        ->toContain('aria-busy="true"')
        ->toContain('data-slot="button-spinner"');
});

it('renders Group 1B containers, feedback, media, and pagination components', function (): void {
    $paginator = new LengthAwarePaginator(
        items: range(1, 10),
        total: 150,
        perPage: 10,
        currentPage: 5,
        options: ['path' => '/users'],
    );

    $html = Blade::render(<<<'BLADE'
        <x-ui::card size="sm">
            <x-ui::card.header>
                <x-ui::card.title>Profile</x-ui::card.title>
                <x-ui::card.description>Manage account</x-ui::card.description>
                <x-ui::card.action><x-ui::button size="sm">Edit</x-ui::button></x-ui::card.action>
            </x-ui::card.header>
            <x-ui::card.content>Body</x-ui::card.content>
            <x-ui::card.footer>Footer</x-ui::card.footer>
        </x-ui::card>
        <x-ui::alert status="danger">
            <x-ui::icon name="triangle-alert" />
            <x-ui::alert.title>Failed</x-ui::alert.title>
            <x-ui::alert.description>Something went wrong.</x-ui::alert.description>
        </x-ui::alert>
        <x-ui::alert status="info" variant="soft">
            <x-ui::icon name="info" />
            <x-ui::alert.title>Notice</x-ui::alert.title>
        </x-ui::alert>
        <x-ui::alert status="warning" variant="outline">
            <x-ui::icon name="triangle-alert" />
            <x-ui::alert.title>Expiring</x-ui::alert.title>
        </x-ui::alert>
        <x-ui::avatar.group>
            <x-ui::avatar size="lg"><x-ui::avatar.image src="/a.png" alt="A" /><x-ui::avatar.fallback>A</x-ui::avatar.fallback><x-ui::avatar.badge status="success" /></x-ui::avatar>
            <x-ui::avatar><x-ui::avatar.image src="" alt="Empty" /><x-ui::avatar.fallback>UI</x-ui::avatar.fallback></x-ui::avatar>
            <x-ui::avatar.group-count>+3</x-ui::avatar.group-count>
        </x-ui::avatar.group>
        <x-ui::breadcrumb>
            <x-ui::breadcrumb.list>
                <x-ui::breadcrumb.item><x-ui::breadcrumb.link href="/" wire:navigate>Home</x-ui::breadcrumb.link></x-ui::breadcrumb.item>
                <x-ui::breadcrumb.separator />
                <x-ui::breadcrumb.item><x-ui::breadcrumb.ellipsis /></x-ui::breadcrumb.item>
                <x-ui::breadcrumb.item><x-ui::breadcrumb.page>Users</x-ui::breadcrumb.page></x-ui::breadcrumb.item>
            </x-ui::breadcrumb.list>
        </x-ui::breadcrumb>
        <x-ui::empty>
            <x-ui::empty.header>
                <x-ui::empty.media variant="icon"><x-ui::icon name="inbox" /></x-ui::empty.media>
                <x-ui::empty.title>No items</x-ui::empty.title>
                <x-ui::empty.description>Create one now.</x-ui::empty.description>
            </x-ui::empty.header>
            <x-ui::empty.content><x-ui::button>Add</x-ui::button></x-ui::empty.content>
        </x-ui::empty>
        <x-ui::item.group>
            <x-ui::item variant="outline" href="/doc" wire:navigate>
                <x-ui::item.media variant="icon"><x-ui::icon name="file" /></x-ui::item.media>
                <x-ui::item.content>
                    <x-ui::item.title>Doc</x-ui::item.title>
                    <x-ui::item.description>Details</x-ui::item.description>
                </x-ui::item.content>
                <x-ui::item.actions><x-ui::badge>New</x-ui::badge></x-ui::item.actions>
            </x-ui::item>
        </x-ui::item.group>
        <x-ui::progress :value="65" status="success"><x-ui::progress.label>Upload</x-ui::progress.label><x-ui::progress.value>65%</x-ui::progress.value></x-ui::progress>
        <x-ui::description-list :columns="2" bordered>
            <x-ui::description-list.item>
                <x-ui::description-list.term>Framework</x-ui::description-list.term>
                <x-ui::description-list.detail>Laravel 13</x-ui::description-list.detail>
            </x-ui::description-list.item>
        </x-ui::description-list>
        <x-ui::image src="/hero.png" alt="Hero" ratio="16 / 9" radius="lg" />
        <x-ui::pagination :paginator="$paginator" />
    BLADE, ['paginator' => $paginator]);

    expect($html)
        ->toContain('data-slot="card-action"')
        ->toContain('data-slot="alert"')
        ->toContain('data-variant="soft"')
        ->toContain('x-data="uiAvatarImage()"')
        ->toContain('data-slot="avatar-group-count"')
        ->not->toContain('alt="Empty"')
        ->toContain('data-slot="breadcrumb-page"')
        ->toContain('data-slot="empty-media"')
        ->toContain('data-slot="item-actions"')
        ->toContain('aria-valuenow="65"')
        ->toContain('data-slot="description-list-detail"')
        ->toContain('aspect-ratio: 16 / 9;')
        ->toContain('data-slot="pagination-ellipsis"')
        ->toContain('href="/users?page=2"')
        ->toContain('aria-current="page"')
        ->not->toContain('data-slot="pagination-jump"')
        ->not->toContain('class=');
});

it('renders Pagination custom jump-to-page control without hidden inputs or inline form submission', function (): void {
    $paginator = new LengthAwarePaginator(
        items: range(1, 10),
        total: 100,
        perPage: 10,
        currentPage: 3,
        options: ['path' => '/users', 'query' => ['status' => 'active']],
    );

    app()->setLocale('zh_CN');
    $cn = Blade::render('<x-ui::pagination :paginator="$paginator" jumpable />', ['paginator' => $paginator]);
    expect($cn)
        ->toContain('data-slot="pagination-jump"')
        ->toContain('data-jumpable')
        ->toContain('uiPaginationJump(')
        ->toContain('max="10"')
        ->toContain('placeholder="3"')
        ->toContain('跳至')
        ->not->toContain('type="hidden"')
        ->not->toContain('<form')
        ->not->toContain('class=');

    app()->setLocale('en');
    $live = Blade::render('<x-ui::pagination :paginator="$paginator" livewire jumpable page-name="p" />', ['paginator' => $paginator]);
    expect($live)
        ->toContain('data-slot="pagination-jump"')
        ->toContain('uiPaginationJump(')
        ->toContain('Go to')
        ->toContain('\u0022pageName\u0022:\u0022p\u0022')
        ->not->toContain('type="hidden"')
        ->not->toContain('class=');
});

it('links Field context automatically to nested form controls and displays Laravel validation errors', function (): void {
    $errors = new ViewErrorBag;
    $errors->put('default', new MessageBag([
        'email' => ['The email address is invalid.'],
    ]));
    View::share('errors', $errors);

    $html = Blade::render(<<<'BLADE'
        <x-ui::field name="email" required>
            <x-ui::field.label>Email</x-ui::field.label>
            <x-ui::input-group>
                <x-ui::input-group.addon><x-ui::icon name="mail" /></x-ui::input-group.addon>
                <x-ui::input-group.input type="email" />
            </x-ui::input-group>
            <x-ui::field.description>We never share it.</x-ui::field.description>
            <x-ui::field.error />
        </x-ui::field>
        <x-ui::textarea name="bio" autogrow value="Hello" />
        <x-ui::checkbox name="agree" checked />
        <x-ui::switch name="notify" status="success" />
        <x-ui::native-select name="role">
            <x-ui::native-select.optgroup label="Team">
                <x-ui::native-select.option value="admin">Admin</x-ui::native-select.option>
            </x-ui::native-select.optgroup>
        </x-ui::native-select>
        <x-ui::table>
            <x-ui::table.caption>Recent invoices</x-ui::table.caption>
            <x-ui::table.header><x-ui::table.row><x-ui::table.head>Name</x-ui::table.head></x-ui::table.row></x-ui::table.header>
            <x-ui::table.body><x-ui::table.row data-state="selected"><x-ui::table.cell>Alice</x-ui::table.cell></x-ui::table.row></x-ui::table.body>
            <x-ui::table.footer><x-ui::table.row><x-ui::table.cell>Total</x-ui::table.cell></x-ui::table.row></x-ui::table.footer>
        </x-ui::table>
    BLADE);

    expect($html)
        ->toContain('for="ui-field-email"')
        ->toContain('id="ui-field-email"')
        ->toContain('name="email"')
        ->toContain('data-invalid')
        ->toContain('aria-invalid="true"')
        ->toContain('aria-describedby="ui-field-email-description ui-field-email-error"')
        ->toContain('The email address is invalid.')
        ->toContain('data-autogrow')
        ->toContain('>Hello</textarea>')
        ->toContain('data-slot="checkbox"')
        ->toContain('role="switch"')
        ->toContain('data-slot="native-select"')
        ->toContain('data-slot="table-container"')
        ->toContain('data-slot="table"')
        ->toContain('data-slot="table-caption"')
        ->toContain('data-slot="table-header"')
        ->toContain('data-slot="table-body"')
        ->toContain('data-slot="table-footer"')
        ->toContain('data-slot="table-row"')
        ->toContain('data-state="selected"')
        ->toContain('data-slot="table-head"')
        ->toContain('data-slot="table-cell"')
        ->not->toContain('data-striped')
        ->not->toContain('data-hoverable')
        ->not->toContain('class=');
});

it('integrates natively with Livewire 4 wire:model and live validation errors', function (): void {
    $component = new class extends Component
    {
        public string $email = '';

        public string $bio = '';

        public bool $agree = false;

        public string $role = 'member';

        public function save(): void
        {
            $this->validate([
                'email' => ['required', 'email'],
            ]);
        }

        public function render(): string
        {
            return <<<'BLADE'
            <div>
                <x-ui::field name="email" required>
                    <x-ui::field.label>Email</x-ui::field.label>
                    <x-ui::input wire:model="email" />
                    <x-ui::field.error />
                </x-ui::field>
                <x-ui::textarea wire:model="bio" />
                <x-ui::checkbox wire:model="agree" />
                <x-ui::native-select wire:model="role">
                    <x-ui::native-select.option value="member">Member</x-ui::native-select.option>
                    <x-ui::native-select.option value="admin">Admin</x-ui::native-select.option>
                </x-ui::native-select>
                <x-ui::button wire:click="save" loading>Save</x-ui::button>
            </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->set('email', 'not-an-email')
        ->set('bio', 'Builder')
        ->set('agree', true)
        ->set('role', 'admin')
        ->call('save')
        ->assertHasErrors(['email'])
        ->assertSeeHtml('aria-invalid="true"')
        ->assertSeeHtml('data-slot="field-error"');
});

it('respects host locale for zh_CN and en translations', function (): void {
    app()->setLocale('zh_CN');
    $cn = Blade::render('<x-ui::spinner /><x-ui::breadcrumb><x-ui::breadcrumb.list /></x-ui::breadcrumb>');
    expect($cn)->toContain('加载中…')->toContain('面包屑导航');

    app()->setLocale('en');
    $en = Blade::render('<x-ui::spinner /><x-ui::breadcrumb><x-ui::breadcrumb.list /></x-ui::breadcrumb>');
    expect($en)->toContain('Loading…')->toContain('Breadcrumb');
});

it('supports Laravel LengthAwarePaginator, SimplePaginator, CursorPaginator, navigate, and omits single-page output', function (): void {
    app()->setLocale('en');

    $singlePage = new LengthAwarePaginator(items: [1, 2], total: 2, perPage: 10, currentPage: 1);
    expect(trim(Blade::render('<x-ui::pagination :paginator="$p" />', ['p' => $singlePage])))->toBe('');

    $lengthAware = new LengthAwarePaginator(
        items: range(11, 20),
        total: 120,
        perPage: 10,
        currentPage: 2,
        options: ['path' => '/posts'],
    );
    $html = Blade::render('<x-ui::pagination :paginator="$p" :on-each-side="1" navigate />', ['p' => $lengthAware]);
    expect($html)
        ->toContain('data-has-summary')
        ->toContain('Showing 11 to 20 of 120 results')
        ->toContain('data-slot="pagination-ellipsis"')
        ->toContain('wire:navigate')
        ->not->toContain('class=');

    $noSummary = Blade::render('<x-ui::pagination :paginator="$p" :summary="false" />', ['p' => $lengthAware]);
    expect($noSummary)->not->toContain('data-slot="pagination-summary"');

    $simple = new Paginator(items: range(1, 11), perPage: 10, currentPage: 2, options: ['path' => '/feed']);
    $simpleHtml = Blade::render('<x-ui::pagination :paginator="$p" />', ['p' => $simple]);
    expect($simpleHtml)
        ->toContain('href="/feed?page=1"')
        ->toContain('href="/feed?page=3"')
        ->not->toContain('data-slot="pagination-summary"')
        ->not->toContain('class=');

    $cursor = new CursorPaginator(
        items: [['id' => 2], ['id' => 3], ['id' => 4]],
        perPage: 2,
        cursor: new Cursor(['id' => 1], true),
        options: ['path' => '/logs', 'parameters' => ['id']],
    );
    $cursorHtml = Blade::render('<x-ui::pagination :paginator="$p" livewire />', ['p' => $cursor]);
    expect($cursorHtml)
        ->toContain('setPage(')
        ->toContain('data-slot="pagination-next"')
        ->not->toContain('class=');
});

it('avoids duplicate IDs on unnamed fields and strips dangling aria-describedby without old() repopulation', function (): void {
    request()->setLaravelSession(app('session.store'));
    session()->flashInput(['agree' => '1', 'notify' => '0']);

    $html = Blade::render(<<<'BLADE'
        <x-ui::checkbox wire:model="agree" />
        <x-ui::switch wire:model="notify" checked />
        <x-ui::field required>
            <x-ui::field.label>Secret</x-ui::field.label>
            <x-ui::input type="text" />
        </x-ui::field>
        <x-ui::field name="plain">
            <x-ui::field.label>Plain</x-ui::field.label>
            <x-ui::input type="text" />
        </x-ui::field>
    BLADE);

    expect($html)
        ->not->toMatch('/<input[^>]*data-slot="checkbox"[^>]*checked/')
        ->toMatch('/<input[^>]*data-slot="switch"[^>]*checked/')
        ->not->toContain('id="ui-field-agree"')
        ->not->toContain('aria-describedby="ui-field-agree-description"')
        ->not->toContain('id="ui-field"')
        ->not->toContain('ui-field-plain-description');
});

it('renders Empty without border by default and enables data-border via border prop', function (): void {
    $default = Blade::render('<x-ui::empty><x-ui::empty.title>Empty</x-ui::empty.title></x-ui::empty>');
    $bordered = Blade::render('<x-ui::empty border><x-ui::empty.title>Empty</x-ui::empty.title></x-ui::empty>');

    expect($default)
        ->toContain('data-slot="empty"')
        ->not->toContain('data-border')
        ->not->toContain('class=');

    expect($bordered)
        ->toContain('data-slot="empty"')
        ->toContain('data-border')
        ->not->toContain('class=');
});
