<?php

declare(strict_types=1);

use Esoboy\Ui\Concerns\WithDataTable;
use Esoboy\Ui\Support\ComponentVariant;
use Esoboy\Ui\Support\DataMapper;
use Esoboy\Ui\Support\UiAttributes;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Blade;
use Illuminate\View\ComponentAttributeBag;
use Livewire\Attributes\Computed;
use Livewire\Component;
use Livewire\Livewire;
use Livewire\WithPagination;

it('renders spinner with inline SVG path without loading the icon catalog', function (): void {
    $html = Blade::render('<x-ui::spinner size="sm" />');

    expect($html)
        ->toContain('data-slot="spinner"')
        ->toContain('M21 12a9 9 0 1 1-6.219-8.56')
        ->not->toContain('data-slot="icon"');
});

it('merges caller aria-describedby, normalizes boolean control attributes, and forwards aria-label on composite controls', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Email" description="Primary contact">
            <x-ui::input name="email" aria-describedby="custom-hint" :disabled="false" :required="false" />
        </x-ui::field>

        <x-ui::select aria-label="Rows per page">
            <x-ui::select.option value="10">10</x-ui::select.option>
        </x-ui::select>
    BLADE);

    expect($html)
        ->toMatch('/aria-describedby="[^"]*custom-hint[^"]*"/')
        ->not->toContain('disabled="false"')
        ->not->toContain('required="false"')
        ->toContain('data-slot="picker-trigger-button"')
        ->toContain('aria-label="Rows per page"');

    $split = UiAttributes::splitControl(new ComponentAttributeBag([
        'aria-label' => 'Status filter',
        'aria-labelledby' => 'status-heading',
        'class' => 'w-48',
    ]), 'select');

    expect($split['ariaLabel'])->toBe('Status filter')
        ->and($split['ariaLabelledBy'])->toBe('status-heading')
        ->and($split['root'])->not->toHaveKey('aria-label')
        ->and($split['control']['aria-label'] ?? null)->toBe('Status filter');
});

it('accepts a null error-bag on Field without throwing a TypeError', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Username" :error-bag="null">
            <x-ui::input name="username" />
        </x-ui::field>
    BLADE);

    expect($html)->toContain('data-slot="field"');
});

it('preserves caller-supplied perPage in WithDataTable and avoids Livewire updated* hook collisions', function (): void {
    $component = new class extends Component
    {
        use WithDataTable;

        public bool $hostUpdatedPerPageCalled = false;

        public function mount(int $perPage = 25): void
        {
            $this->perPage = $perPage;
        }

        public function updatedPerPage(): void
        {
            $this->hostUpdatedPerPageCalled = true;
        }

        public function render(): string
        {
            return '<div>{{ $perPage }}|{{ $hostUpdatedPerPageCalled ? "yes" : "no" }}</div>';
        }
    };

    Livewire::test($component::class, ['perPage' => 50])
        ->assertSet('perPage', 50)
        ->set('perPage', 25)
        ->assertSet('perPage', 25)
        ->assertSet('hostUpdatedPerPageCalled', true);
});

it('fails closed on WithDataTable sorting when sortableColumns is empty and sanitizes tampered sort state', function (): void {
    $noSortComponent = new class extends Component
    {
        use WithDataTable;

        /** @return array{0: string, 1: 'asc'|'desc'} */
        #[Computed]
        public function currentSort(): array
        {
            return $this->resolveSort(default: 'created_at', defaultDirection: 'desc');
        }

        public function render(): string
        {
            return '<div data-sort="{{ $this->currentSort[0] }}:{{ $this->currentSort[1] }}"></div>';
        }
    };

    Livewire::test($noSortComponent::class)
        ->assertSeeHtml('data-sort="created_at:desc"')
        ->call('sort', 'name')
        ->assertSet('sortBy', '')
        ->assertSet('sortDirection', 'asc')
        ->assertSeeHtml('data-sort="created_at:desc"')
        ->set('sortBy', 'password')
        ->assertSet('sortBy', '')
        ->assertSet('sortDirection', 'asc')
        ->set('sortDirection', 'desc')
        ->assertSet('sortDirection', 'asc')
        ->assertSeeHtml('data-sort="created_at:desc"');

    $whitelistedComponent = new class extends Component
    {
        use WithDataTable;

        /** @return list<string> */
        protected function sortableColumns(): array
        {
            return ['name', 'amount'];
        }

        public function render(): string
        {
            return '<div>{{ $sortBy }}:{{ $sortDirection }}</div>';
        }
    };

    Livewire::test($whitelistedComponent::class)
        ->set('sortBy', 'name')
        ->assertSet('sortBy', 'name')
        ->set('sortDirection', 'invalid')
        ->assertSet('sortDirection', 'asc')
        ->set('sortDirection', 'desc')
        ->assertSet('sortDirection', 'desc')
        ->set('sortBy', 'secret_column')
        ->assertSet('sortBy', '')
        ->assertSet('sortDirection', 'asc');
});

it('keeps WithDataTable URL-agnostic by default and supports opt-in syncUrlState with sanitization', function (): void {
    $defaultComponent = new class extends Component
    {
        use WithDataTable;

        /** @return list<string> */
        protected function sortableColumns(): array
        {
            return ['name'];
        }

        public function render(): string
        {
            return '<div>{{ $sortBy }}:{{ $sortDirection }}:{{ $perPage }}</div>';
        }
    };

    Livewire::withQueryParams([
        'sortBy' => 'name',
        'sortDirection' => 'desc',
        'perPage' => 50,
    ])->test($defaultComponent::class)
        ->assertSet('sortBy', '')
        ->assertSet('sortDirection', 'asc')
        ->assertSet('perPage', 15);

    $urlSyncedComponent = new class extends Component
    {
        use WithDataTable;

        /** @return list<string> */
        protected function sortableColumns(): array
        {
            return ['name', 'created_at'];
        }

        protected function syncUrlState(): bool
        {
            return true;
        }

        protected function defaultPerPage(): int
        {
            return 25;
        }

        public function render(): string
        {
            return '<div>{{ $sortBy }}:{{ $sortDirection }}:{{ $perPage }}</div>';
        }
    };

    $instance = new $urlSyncedComponent;
    expect($instance->queryStringWithDataTable())->toBe([
        'sortBy' => ['except' => '', 'history' => false],
        'sortDirection' => ['except' => 'asc', 'history' => false],
        'perPage' => ['except' => 25, 'history' => false],
    ]);

    Livewire::withQueryParams([
        'sortBy' => 'name',
        'sortDirection' => 'desc',
        'perPage' => 50,
    ])->test($urlSyncedComponent::class)
        ->assertSet('sortBy', 'name')
        ->assertSet('sortDirection', 'desc')
        ->assertSet('perPage', 50);

    Livewire::withQueryParams([
        'sortBy' => 'password',
        'sortDirection' => 'sideways',
        'perPage' => 9999,
    ])->test($urlSyncedComponent::class)
        ->assertSet('sortBy', '')
        ->assertSet('sortDirection', 'asc')
        ->assertSet('perPage', 25);
});

it('resets the configured pageName in WithDataTable when sorting or filtering', function (): void {
    $component = new class extends Component
    {
        use WithDataTable;
        use WithPagination;

        public string $search = '';

        /** @return list<string> */
        protected function filterProperties(): array
        {
            return ['search'];
        }

        /** @return list<string> */
        protected function sortableColumns(): array
        {
            return ['name'];
        }

        protected function pageName(): string
        {
            return 'usersPage';
        }

        public function render(): string
        {
            return '<div>{{ $this->getPage("usersPage") }}|{{ $this->getPage("page") }}</div>';
        }
    };

    Livewire::test($component::class)
        ->call('setPage', 3, 'usersPage')
        ->call('setPage', 2, 'page')
        ->assertSeeHtml('3|2')
        ->call('sort', 'name')
        ->assertSeeHtml('1|2')
        ->call('setPage', 4, 'usersPage')
        ->assertSeeHtml('4|2')
        ->set('search', 'alice')
        ->assertSeeHtml('1|2');
});

it('disambiguates cross-branch identical child values in DataMapper::flattenTreeByPath and Cascader', function (): void {
    $options = [
        [
            'value' => '2025',
            'label' => '2025',
            'children' => [
                ['value' => 'Q1', 'label' => '2025 Q1'],
            ],
        ],
        [
            'value' => '2026',
            'label' => '2026',
            'children' => [
                ['value' => 'Q1', 'label' => '2026 Q1'],
            ],
        ],
    ];

    $flat = DataMapper::flattenTreeByPath(DataMapper::tree($options));

    expect($flat)
        ->toHaveKey("2025\u{001F}Q1")
        ->toHaveKey("2026\u{001F}Q1")
        ->and($flat["2025\u{001F}Q1"]['label'])->toBe('2025 Q1')
        ->and($flat["2026\u{001F}Q1"]['label'])->toBe('2026 Q1');

    $html = Blade::render('<x-ui::cascader :options="$options" />', compact('options'));

    expect($html)
        ->toContain('x-ref="optionsData"')
        ->toContain('2025 Q1')
        ->toContain('2026 Q1');
});

it('detects data URI media types and sets lazy/preload attributes in composable MediaPreview', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::media-preview>
            <x-ui::media-preview.content>
                <x-ui::media-preview.item src="data:video/mp4;base64,AAAA" alt="Inline clip" />
                <x-ui::media-preview.item src="data:audio/mpeg;base64,BBBB" alt="Inline audio" />
                <x-ui::media-preview.item src="https://example.com/photo.jpg" alt="Photo" />
            </x-ui::media-preview.content>
        </x-ui::media-preview>
    BLADE);

    expect($html)
        ->toContain('<video')
        ->toContain('<audio')
        ->toContain('preload="none"')
        ->toContain('loading="lazy"')
        ->toContain('decoding="async"');
});

it('composes caller x-on:click handlers on menu items and overlay triggers/closes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::dropdown-menu>
            <x-ui::dropdown-menu.trigger><x-ui::button>Menu</x-ui::button></x-ui::dropdown-menu.trigger>
            <x-ui::dropdown-menu.content>
                <x-ui::dropdown-menu.item x-on:click="doSomething()">Action</x-ui::dropdown-menu.item>
            </x-ui::dropdown-menu.content>
        </x-ui::dropdown-menu>

        <x-ui::dialog>
            <x-ui::dialog.trigger x-on:click="trackOpen()"><x-ui::button>Open</x-ui::button></x-ui::dialog.trigger>
            <x-ui::dialog.content>
                <x-ui::dialog.close x-on:click="trackClose()"><x-ui::button>Done</x-ui::button></x-ui::dialog.close>
            </x-ui::dialog.content>
        </x-ui::dialog>

        <x-ui::alert-dialog>
            <x-ui::alert-dialog.content>
                <x-ui::alert-dialog.action x-on:click="confirmDelete()">Delete</x-ui::alert-dialog.action>
            </x-ui::alert-dialog.content>
        </x-ui::alert-dialog>
    BLADE);

    expect($html)
        ->toContain('doSomething(); selectItem(false, $event)')
        ->toContain('trackOpen(); show($el, $event)')
        ->toContain('trackClose(); hide()')
        ->toContain('confirmDelete(); hide()');
});

it('keeps wrapper directives on root for password-input and native-select and lets explicit disabled=false override Field disabled', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Secret" disabled>
            <x-ui::password-input name="secret" :disabled="false" wire:key="pw-1" x-show="showPw" />
        </x-ui::field>

        <x-ui::native-select name="country" wire:key="ns-1" x-show="showCountry">
            <option value="us">US</option>
        </x-ui::native-select>
    BLADE);

    expect($html)
        ->toMatch('/<div[^>]*data-slot="password-input"[^>]*wire:key="pw-1"[^>]*x-show="showPw"/')
        ->not->toMatch('/<div[^>]*data-slot="password-input"[^>]*data-disabled/')
        ->toMatch('/<input[^>]*data-slot="input"[^>]*name="secret"(?![^>]*\bdisabled\b)/')
        ->toMatch('/<div[^>]*data-slot="native-select-wrapper"[^>]*wire:key="ns-1"[^>]*x-show="showCountry"/');
});

it('places wire:ignore directly on canvas in signature and cropper', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::signature />
        <x-ui::cropper />
    BLADE);

    expect($html)
        ->toMatch('/<canvas[^>]*wire:ignore[^>]*data-slot="signature-canvas"/')
        ->toMatch('/<canvas[^>]*wire:ignore[^>]*data-slot="cropper-canvas"/')
        ->not->toMatch('/<div[^>]*data-slot="signature"[^>]*wire:ignore/')
        ->not->toMatch('/<div[^>]*data-slot="cropper"[^>]*wire:ignore/');
});

it('propagates Field required to radio-group and isolates toggle-group item disabled state', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Plan" required>
            <x-ui::radio-group name="plan">
                <x-ui::radio-group.item value="pro" label="Pro" />
            </x-ui::radio-group>
        </x-ui::field>

        <x-ui::toggle-group>
            <x-ui::toggle-group.item value="a" disabled>A</x-ui::toggle-group.item>
            <x-ui::toggle-group.item value="b">B</x-ui::toggle-group.item>
        </x-ui::toggle-group>
    BLADE);

    expect($html)
        ->toMatch('/<div[^>]*data-slot="radio-group"[^>]*aria-required="true"/')
        ->toMatch('/<button[^>]*data-value="b"(?![^>]*\bdisabled\b)[^>]*>/');
});

it('emits valid ARIA links for accordion/tabs, sibling clear buttons for pickers, and mirrors all editor config attributes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::accordion>
            <x-ui::accordion.item value="faq-1">
                <x-ui::accordion.trigger>Question</x-ui::accordion.trigger>
                <x-ui::accordion.content>Answer</x-ui::accordion.content>
            </x-ui::accordion.item>
        </x-ui::accordion>

        <x-ui::tabs value="标签 页">
            <x-ui::tabs.list>
                <x-ui::tabs.trigger value="标签 页">Tab 1</x-ui::tabs.trigger>
            </x-ui::tabs.list>
            <x-ui::tabs.content value="标签 页">Body</x-ui::tabs.content>
        </x-ui::tabs>

        <x-ui::select clearable>
            <x-ui::select.option value="a">A</x-ui::select.option>
        </x-ui::select>

        <x-ui::editor
            input-type="html"
            output-type="html"
            :upload-pasted="false"
            :upload-remote-images="false"
            lang="zh-CN"
            aria-label="Article body"
            aria-labelledby="body-heading"
            aria-errormessage="body-error"
        />
    BLADE);

    expect($html)
        ->toContain('x-bind:aria-controls="$id(\'ui-accordion\') + \'-content\'"')
        ->toContain('x-bind:aria-labelledby="$id(\'ui-accordion\') + \'-trigger\'"')
        ->not->toContain('ui-tab-标签 页')
        ->toContain('data-slot="picker-trigger-button"')
        ->toContain('data-slot="select-clear"')
        ->toContain('data-upload-pasted="false"')
        ->toContain('data-upload-remote-images="false"')
        ->toContain('data-lang="zh-CN"')
        ->toContain('data-aria-label="Article body"')
        ->toContain('data-aria-labelledby="body-heading"')
        ->toContain('data-aria-errormessage="body-error"');
});

it('never leaks Livewire morph markers into textarea, code-block, empty conditional slots, or calendar selects', function (): void {
    expect(UiAttributes::stripMorphMarkers('<!--[if BLOCK]><![endif]-->hi<!--[if ENDBLOCK]><![endif]-->'))->toBe('hi')
        ->and(UiAttributes::hasSlotContent('<!--[if BLOCK]><![endif]-->  <!--[if ENDBLOCK]><![endif]-->'))->toBeFalse()
        ->and(UiAttributes::hasSlotContent('<!--[if BLOCK]><![endif]-->hello<!--[if ENDBLOCK]><![endif]-->'))->toBeTrue();

    $component = new class extends Component
    {
        public string $bio = '';

        public bool $show = false;

        public string $snippet = "echo 1;\necho 2;";

        public function render(): string
        {
            return <<<'BLADE'
            <div>
                <div data-case="ta-model"><x-ui::textarea wire:model="bio" /></div>
                <div data-case="ta-value"><x-ui::textarea value="PropValue" /></div>
                <div data-case="ta-slot"><x-ui::textarea>SlotValue</x-ui::textarea></div>
                <div data-case="ta-cond"><x-ui::textarea value="Fallback">@if($show) Conditional @endif</x-ui::textarea></div>
                <div data-case="cb-prop"><x-ui::code-block :code="$snippet" /></div>
                <div data-case="cb-numbered"><x-ui::code-block :code="$snippet" line-numbers /></div>
                <div data-case="cb-slot"><x-ui::code-block>@if($show) echo "yes"; @else echo "no"; @endif</x-ui::code-block></div>
                <div data-case="sep-cond"><x-ui::separator>@if($show) Label @endif</x-ui::separator></div>
                <div data-case="err-cond"><x-ui::field name="email"><x-ui::field.error>@if($show) Custom @endif</x-ui::field.error></x-ui::field></div>
                <div data-case="calendar"><x-ui::calendar /></div>
            </div>
            BLADE;
        }
    };

    $test = Livewire::test($component::class);
    $html = $test->html();

    expect($html)
        ->toMatch('/data-case="ta-model"><textarea[^>]*><\/textarea>/')
        ->toMatch('/data-case="ta-value"><textarea[^>]*>PropValue<\/textarea>/')
        ->toMatch('/data-case="ta-slot"><textarea[^>]*>SlotValue<\/textarea>/')
        ->toMatch('/data-case="ta-cond"><textarea[^>]*>Fallback<\/textarea>/')
        ->not->toMatch('/<textarea[^>]*>[^<]*<!--\[if (?:END)?BLOCK\]>/s')
        ->toContain('<code x-ref="code" data-slot="code-block-code">echo 1;')
        ->toContain('<code x-ref="code" data-slot="code-block-code">echo &quot;no&quot;;</code>')
        ->not->toContain('&lt;!--[if BLOCK]')
        ->not->toContain('&lt;!--[if ENDBLOCK]')
        ->not->toMatch('/<code[^>]*><!--\[if (?:END)?BLOCK\]>/')
        ->not->toMatch('/<select[^>]*><!--\[if (?:END)?BLOCK\]>/')
        ->not->toMatch('/data-case="sep-cond"><div[^>]*data-labeled/')
        ->not->toMatch('/data-case="err-cond">.*data-slot="field-error"/s');

    $shownHtml = $test->set('show', true)->html();
    expect($shownHtml)
        ->toMatch('/data-case="ta-cond"><textarea[^>]*>\s*Conditional\s*<\/textarea>/')
        ->toContain('<code x-ref="code" data-slot="code-block-code">echo &quot;yes&quot;;</code>')
        ->toMatch('/data-case="sep-cond"><div[^>]*data-labeled/')
        ->toMatch('/data-case="err-cond">.*data-slot="field-error"[^>]*>.*Custom/s');
});

it('avoids root-wrapping and redundant Livewire morph markers on buttons, markers, actions, and slot fallbacks', function (): void {
    $component = new class extends Component
    {
        public string $href = '/docs';

        public function save(int $id = 1): void {}

        public function render(): string
        {
            return <<<'BLADE'
            <div>
                <div data-case="zero-markers">
                    <x-ui::button>Save</x-ui::button>
                    <x-ui::button wire:click="save(1)" loading>Submit</x-ui::button>
                    <x-ui::marker :href="$href">New</x-ui::marker>
                    <x-ui::message.action :href="$href">Link</x-ui::message.action>
                    <x-ui::sidebar.menu-sub-button :href="$href">Sub</x-ui::sidebar.menu-sub-button>
                    <x-ui::mentions.item value="alice" label="Alice" />
                    <x-ui::timeline.indicator />
                    <table><tbody><x-ui::data-table.empty :colspan="2" /></tbody></table>
                </div>
                <div data-case="dyn-btn"><x-ui::button :href="$href">Docs</x-ui::button></div>
            </div>
            BLADE;
        }
    };

    $html = Livewire::test($component::class)->html();

    preg_match('/<div data-case="zero-markers">(.*?)<\/div>\s*<div data-case="dyn-btn">(.*?)<\/div>/s', $html, $matches);
    $zeroSection = $matches[1] ?? '';
    $dynBtnSection = $matches[2] ?? '';

    expect($zeroSection)
        ->toContain('<button data-slot="button"')
        ->toContain('<a data-slot="marker"')
        ->toContain('<a data-slot="message-action"')
        ->toContain('<a data-slot="sidebar-menu-sub-button"')
        ->toContain('data-slot="mentions-item"')
        ->toContain('data-slot="timeline-dot"')
        ->toContain('data-slot="data-table-empty"')
        ->not->toContain('<!--[if BLOCK]><![endif]-->')
        ->not->toContain('<!--[if ENDBLOCK]><![endif]-->')
        ->and(trim($dynBtnSection))
        ->toStartWith('<a ')
        ->toEndWith('</a>');
});

it('enforces domain compliance across all popover, dialog, form, and variant contracts', function (): void {
    $viewsRoot = dirname(__DIR__, 2).'/resources/views';
    $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($viewsRoot));

    foreach ($iterator as $file) {
        if (! $file->isFile() || ! str_ends_with($file->getFilename(), '.blade.php')) {
            continue;
        }
        $content = file_get_contents($file->getPathname()) ?: '';
        $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($viewsRoot) + 1));

        if (preg_match('/<dialog\b/', $content) === 1 || preg_match('/\bpopover="(?:auto|manual)"/', $content) === 1) {
            expect($content)->toContain('wire:ignore.self');
        }

        expect($content)->not->toMatch('/type=["\']hidden["\']/');

        $withoutPhpBlocks = preg_replace('/@php\b.*?@endphp|<\?php.*?\?>|\{\{--.*?--\}\}/s', '', $content) ?? $content;
        expect($withoutPhpBlocks)
            ->not->toMatch(
                '/\B@(?:if|elseif|else|endif|unless|endunless|isset|endisset|empty|endempty|switch|endswitch|foreach|endforeach|forelse|endforelse|for|endfor|while|endwhile|auth|endauth|guest|endguest|error|enderror)\b/',
                "Component template [{$relative}] must not use Blade control-flow directives inside HTML; assemble attributes in @php or use native <?php ?> blocks to avoid Livewire morph marker comments.",
            );
    }

    expect(ComponentVariant::FORBIDDEN)->toContain('type');
});

it('renders code-block and pagination inside Livewire without emitting morph marker comments', function (): void {
    $component = new class extends Component
    {
        public function getPaginatorProperty(): LengthAwarePaginator
        {
            return new LengthAwarePaginator(
                items: ['a', 'b'],
                total: 20,
                perPage: 2,
                currentPage: 2,
                options: ['path' => '/items'],
            );
        }

        public function render(): string
        {
            return <<<'BLADE'
            <div>
                <x-ui::code-block title="demo.php" language="php" code="echo 1;" />
                <x-ui::pagination :paginator="$this->paginator" summary jumpable />
            </div>
            BLADE;
        }
    };

    $html = Livewire::test($component::class)->html();

    expect($html)
        ->toContain('data-slot="code-block"')
        ->toContain('data-slot="pagination"')
        ->not->toContain('<!--[if BLOCK]><![endif]-->')
        ->not->toContain('<!--[if ENDBLOCK]><![endif]-->');
});
