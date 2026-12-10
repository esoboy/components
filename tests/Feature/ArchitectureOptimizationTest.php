<?php

declare(strict_types=1);

use Esoboy\Ui\Support\FieldContext;
use Esoboy\Ui\Support\Icons;
use Esoboy\Ui\Support\UiAssets;
use Esoboy\Ui\UiServiceProvider;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\ServiceProvider;
use Livewire\Component;
use Livewire\Livewire;

it('disambiguates duplicate field names across multiple forms on the same page', function (): void {
    $html = Blade::render(<<<'BLADE'
        <form id="login">
            <x-ui::field name="email">
                <x-ui::field.label>Login Email</x-ui::field.label>
                <x-ui::input type="email" />
            </x-ui::field>
        </form>
        <form id="register">
            <x-ui::field name="email">
                <x-ui::field.label>Register Email</x-ui::field.label>
                <x-ui::input type="email" />
            </x-ui::field>
        </form>
    BLADE);

    preg_match_all('/<label[^>]*\bfor="([^"]+)"/', $html, $labelFors);
    preg_match_all('/<input[^>]*\bid="([^"]+)"/', $html, $inputIds);

    expect($labelFors[1])->toHaveCount(2)
        ->and($inputIds[1])->toHaveCount(2)
        ->and($labelFors[1][0])->toBe($inputIds[1][0])
        ->and($labelFors[1][1])->toBe($inputIds[1][1])
        ->and($inputIds[1][0])->not->toBe($inputIds[1][1]);
});

it('switches translations cleanly between en and standard zh_CN without Blaze compile-time locale baking', function (): void {
    app()->setLocale('en');
    $enHtml = Blade::render('<x-ui::button :loading="true">Save</x-ui::button><x-ui::spinner />');

    app()->setLocale('zh_CN');
    $zhHtml = Blade::render('<x-ui::button :loading="true">保存</x-ui::button><x-ui::spinner />');

    app()->setLocale('en');

    expect($enHtml)
        ->toContain('aria-label="Loading…"')
        ->and($zhHtml)
        ->toContain('aria-label="加载中…"')
        ->and(__('ui::ui.loading', [], 'zh_CN'))->toBe('加载中…')
        ->and(__('ui::ui.loading', [], 'en'))->toBe('Loading…');
});

it('preserves dynamic props on button-group separator, calendar aria-label, wire:navigate.hover, and safe color swatches', function (): void {
    $component = new class extends Component
    {
        public bool $decorative = true;

        public string $plan = 'pro';

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::button-group>
                        <x-ui::button href="/dashboard" wire:navigate.hover>Dashboard</x-ui::button>
                        <x-ui::button-group.separator :decorative="$decorative" />
                        <x-ui::button>Action</x-ui::button>
                    </x-ui::button-group>

                    <x-ui::radio-group wire:model="plan">
                        <x-ui::radio-group.item value="free">Free</x-ui::radio-group.item>
                        <x-ui::radio-group.item value="pro">Pro</x-ui::radio-group.item>
                    </x-ui::radio-group>

                    <x-ui::calendar aria-label="Birthday picker" />

                    <x-ui::color-picker :presets="['#2563eb', 'rgb(16, 185, 129)', 'red; background:url(javascript:alert(1))']" />
                </div>
            BLADE;
        }
    };

    $test = Livewire::test($component::class);
    $html = $test->html();

    expect($html)
        ->toContain('wire:navigate.hover')
        ->toContain('data-group-separator')
        ->toContain('role="none"')
        ->toContain('x-data="uiRadioGroup(')
        ->toContain('x-modelable="value"')
        ->toContain('aria-label="Birthday picker"')
        ->toContain('background-color: #2563eb')
        ->toContain('background-color: rgb(16, 185, 129)')
        ->not->toContain('javascript:');

    $nonDecorative = $test->set('decorative', false)->html();
    expect($nonDecorative)
        ->toContain('role="separator"')
        ->toContain('aria-orientation="vertical"');
});

it('serves Strategy A lazy chunks and editor ESM chunks via UiAssets with immutable cache and rejects traversal or core bundles', function (): void {
    app()->usePublicPath(Storage::fake('opt-serve-public')->path(''));
    UiAssets::flushCache();

    foreach (['chunks/cropper.js', 'chunks/signature.js', 'chunks/tour.js'] as $chunk) {
        $url = UiAssets::url($chunk);
        $response = $this->get($url)
            ->assertOk()
            ->assertHeader('Content-Type', 'text/javascript; charset=utf-8');

        expect($response->isImmutable())->toBeTrue();

        $this->get($url, ['If-None-Match' => (string) $response->getEtag()])->assertStatus(304);
    }

    // Editor ESM sub-chunks resolve relative to editor.js's versioned URL
    $editorVersion = UiAssets::version('editor.js');
    $editorChunks = glob(UiAssets::DIRECTORY.'/editor/*.js') ?: [];
    expect($editorChunks)->not->toBeEmpty();

    foreach ($editorChunks as $chunkPath) {
        $relative = 'editor/'.basename($chunkPath);
        $this->get(route('esoboy.ui.editor-asset', ['version' => $editorVersion, 'file' => $relative]))
            ->assertOk()
            ->assertHeader('Content-Type', 'text/javascript; charset=utf-8');
    }

    // Core bundles and path traversal must never be served
    $this->get(route('esoboy.ui.editor-asset', ['version' => $editorVersion, 'file' => 'ui.js']))->assertNotFound();
    $this->get(route('esoboy.ui.editor-asset', ['version' => $editorVersion, 'file' => 'ui.css']))->assertNotFound();
    $this->get(route('esoboy.ui.editor-asset', ['version' => $editorVersion, 'file' => '../composer.json']))->assertNotFound();
});

it('registers ui-lang and ui-assets publish groups cleanly with zh_CN and lazy chunks', function (): void {
    $assetPaths = ServiceProvider::pathsToPublish(UiServiceProvider::class, 'ui-assets');
    $langPaths = ServiceProvider::pathsToPublish(UiServiceProvider::class, 'ui-lang');

    expect($assetPaths)->not->toBeEmpty()
        ->and(array_values($assetPaths))->toContain(public_path('vendor/esoboy/ui/chunks/cropper.js'))
        ->and(array_values($assetPaths))->toContain(public_path('vendor/esoboy/ui/chunks/signature.js'))
        ->and(array_values($assetPaths))->toContain(public_path('vendor/esoboy/ui/chunks/tour.js'))
        ->and(array_values($assetPaths))->not->toContain(public_path('vendor/esoboy/ui/ui.js'))
        ->and(array_values($assetPaths))->not->toContain(public_path('vendor/esoboy/ui/ui.css'))
        ->and($langPaths)->toHaveKey(dirname(__DIR__, 2).'/lang');

    expect(is_file(dirname(__DIR__, 2).'/lang/zh_CN/ui.php'))->toBeTrue()
        ->and(is_file(dirname(__DIR__, 2).'/lang/en/ui.php'))->toBeTrue()
        ->and(is_dir(dirname(__DIR__, 2).'/lang/cn'))->toBeFalse();
});

it('loads Lucide icons via core fast-path and per-prefix shards with ranked search', function (): void {
    expect(Icons::exists('check'))->toBeTrue()
        ->and(Icons::svg('check'))->toContain('<path')
        ->and(Icons::exists('rocket'))->toBeTrue()
        ->and(Icons::svg('rocket'))->toContain('<path')
        ->and(Icons::exists('definitely-not-a-real-lucide-icon'))->toBeFalse()
        ->and(Icons::svg('definitely-not-a-real-lucide-icon'))->toBeNull()
        ->and(count(Icons::names()))->toBeGreaterThan(1000)
        ->and(Icons::search('check', 5)[0])->toBe('check');
});

it('flushes stale FieldContext stack frames on Livewire::flushState for Octane safety', function (): void {
    FieldContext::push(new FieldContext(
        id: 'leaked-id',
        name: 'leaked',
        errorKey: 'leaked',
        errorBag: 'default',
        invalid: false,
        disabled: false,
        required: false,
        descriptionId: null,
        errorId: null,
    ));
    expect(FieldContext::current()?->id)->toBe('leaked-id');

    Livewire::flushState();

    expect(FieldContext::current())->toBeNull();
});

it('registers lazy module chunk assets for cropper, signature, and tour components on demand', function (): void {
    foreach ([
        ['cropper', '<x-ui::cropper src="/demo.jpg" />', 'chunks/cropper.js'],
        ['signature', '<x-ui::signature />', 'chunks/signature.js'],
        ['tour', '<x-ui::tour><x-ui::tour.step target="#a" title="Step 1" /></x-ui::tour>', 'chunks/tour.js'],
    ] as [$label, $template, $chunk]) {
        $component = new class extends Component
        {
            public bool $show = false;

            public string $tpl = '';

            public function reveal(): void
            {
                $this->show = true;
            }

            public function render(): string
            {
                return '<div>'.($this->show ? $this->tpl : '').'</div>';
            }
        };

        $test = Livewire::test($component::class, ['tpl' => $template]);
        expect($test->snapshot['memo']['assets'] ?? [])->toBeEmpty();

        $test->call('reveal');
        $assetKeys = $test->snapshot['memo']['assets'] ?? [];
        expect($assetKeys)->toHaveCount(1);
        $assetKey = (string) $assetKeys[0];

        $test->assertJsonCount(1, 'assets')
            ->assertJsonPath('assets.'.$assetKey, static fn (string $markup): bool => str_contains($markup, $chunk)
                && str_contains($markup, 'type="module"')
                && str_contains($markup, 'data-navigate-once'));
        expect($test->html())->toContain('data-slot="'.$label.'"');
    }
});
