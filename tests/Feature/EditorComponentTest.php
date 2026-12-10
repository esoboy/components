<?php

declare(strict_types=1);

use Esoboy\Ui\Support\EditorAssets;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Livewire\Component;
use Livewire\Livewire;

it('keeps editor locales self-contained inside editor/src/locales and out of component library lang/', function (): void {
    $root = dirname(__DIR__, 2);

    expect(is_file($root.'/lang/zh_CN/editor.json'))->toBeFalse()
        ->and(is_file($root.'/lang/zh_CN/editor.php'))->toBeFalse()
        ->and(is_file($root.'/lang/en/editor.json'))->toBeFalse()
        ->and(is_file($root.'/lang/en/editor.php'))->toBeFalse()
        ->and(is_file($root.'/src/Support/EditorTranslations.php'))->toBeFalse();

    $zh = json_decode((string) file_get_contents($root.'/editor/src/locales/zh-CN.json'), true, flags: JSON_THROW_ON_ERROR);
    $en = json_decode((string) file_get_contents($root.'/editor/src/locales/en.json'), true, flags: JSON_THROW_ON_ERROR);

    expect(is_array($zh))->toBeTrue()
        ->and(is_array($en))->toBeTrue()
        ->and(array_keys($zh))->toBe(array_keys($en))
        ->and($zh)->not->toHaveKey('words')
        ->and($zh)->not->toHaveKey('oneWord')
        ->and($zh)->not->toHaveKey('useRegex')
        ->and($zh)->not->toHaveKey('contentTooLong')
        ->and($zh)->not->toHaveKey('sourceTooLong')
        ->and($zh)->toHaveKey('characterLimitProgress')
        ->and($zh)->toHaveKey('aspectRatio')
        ->and($zh['clearStyles'])->toBe('清除样式')
        ->and($zh['clearStylesAndFormat'])->toContain('同时清除格式')
        ->and($en['clearStyles'])->toBe('Clear styles')
        ->and($zh['markdownSource'])->toBe('Markdown 源码')
        ->and($en['markdownSource'])->toBe('Markdown source');
});

it('renders thin x-ui::editor Blade wrapper without class attributes, lets editor decide its own language by default, and forwards explicit attributes', function (): void {
    app()->setLocale('zh_CN');

    $defaultHtml = Blade::render('<x-ui::editor id="auto-lang-editor" name="summary" input-type="html" output-type="html" />');

    expect($defaultHtml)
        ->toContain('<esoboy-editor')
        ->toContain('id="auto-lang-editor"')
        ->toContain('input-type="html"')
        ->toContain('output-type="html"')
        ->not->toContain('lang=')
        ->not->toContain('max-height=')
        ->not->toContain('data-messages=')
        ->not->toContain('aria-label=');

    $unboundedHtml = Blade::render('<x-ui::editor id="unbounded-editor" input-type="html" output-type="html" max-height="none" />');
    expect($unboundedHtml)
        ->toContain('max-height="none"')
        ->toContain('data-max-height="none"');

    $unboundedBoolHtml = Blade::render('<x-ui::editor id="unbounded-bool-editor" input-type="html" output-type="html" :max-height="false" />');
    expect($unboundedBoolHtml)
        ->toContain('max-height="none"')
        ->toContain('data-max-height="none"');

    $html = Blade::render(<<<'BLADE'
        <x-ui::field id="post-body" name="body" required>
            <x-ui::field.label>文章正文</x-ui::field.label>
            <x-ui::editor
                lang="en"
                input-type="markdown"
                output-type="markdown"
                toolbar-preset="full"
                upload-event="app:editor-upload"
                media-select-event="app:open-media"
                resolved-event="app:media-resolved"
                placeholder="请输入正文…"
                max-height="420px"
                min-height="240px"
                maxlength="5000"
                toolbar-collapsed="true"
                aria-label="自定义编辑器标签"
                aria-labelledby="post-heading"
                aria-errormessage="post-error"
                x-on:editor-upload="handleUpload($event.detail)"
            />
            <x-ui::field.description>支持 Markdown 与富文本</x-ui::field.description>
        </x-ui::field>
    BLADE);

    expect($html)
        ->toContain('data-slot="editor"')
        ->toContain('data-slot="editor-host"')
        ->toContain('wire:ignore')
        ->toContain('<esoboy-editor')
        ->toContain('id="post-body"')
        ->toContain('lang="en"')
        ->toContain('placeholder="请输入正文…"')
        ->toContain('max-height="420px"')
        ->toContain('min-height="240px"')
        ->toContain('maxlength="5000"')
        ->toContain('toolbar-collapsed="true"')
        ->toContain('data-placeholder="请输入正文…"')
        ->toContain('data-max-height="420px"')
        ->toContain('data-min-height="240px"')
        ->toContain('data-maxlength="5000"')
        ->toContain('data-toolbar-collapsed="true"')
        ->toContain('aria-label="自定义编辑器标签"')
        ->toContain('input-type="markdown"')
        ->toContain('output-type="markdown"')
        ->toContain('toolbar-preset="full"')
        ->toContain('upload-pasted="true"')
        ->toContain('upload-remote-images="false"')
        ->toContain('aria-labelledby="post-heading"')
        ->toContain('aria-errormessage="post-error"')
        ->toContain('data-required')
        ->toContain('aria-required="true"')
        ->not->toContain('type="hidden"')
        ->not->toMatch('/<esoboy-editor[^>]*\srequired(?:\s|>|=)/')
        ->toContain('app:editor-upload')
        ->toContain('app:open-media')
        ->toContain('app:media-resolved')
        ->toContain('\u0022hasUploadListener\u0022:true')
        ->not->toContain('data-messages=')
        ->not->toMatch('/\bclass\s*=/');
});

it('injects editor.css and editor.js into head exactly once even when multiple x-ui::editor components render on the same Blade page', function (): void {
    Route::get('/_test/multi-editor-blade', fn () => response(Blade::render(<<<'BLADE'
        <!doctype html>
        <html>
        <head><title>Editors</title></head>
        <body>
            <form>
                <x-ui::editor id="first-editor" name="summary" input-type="html" output-type="html" value="<p>One</p>" />
                <x-ui::editor id="second-editor" name="body" input-type="html" output-type="html" value="<p>Two</p>" />
                <x-ui::editor id="third-editor" name="notes" input-type="html" output-type="html" value="<p>Three</p>" />
            </form>
        </body>
        </html>
    BLADE)));

    Route::get('/_test/no-editor-blade', fn () => response(Blade::render(<<<'BLADE'
        <!doctype html>
        <html>
        <head><title>Plain</title></head>
        <body><x-ui::button>Save</x-ui::button></body>
        </html>
    BLADE)));

    $cssUrl = EditorAssets::url('editor.css');
    $jsUrl = EditorAssets::url('editor.js');

    $withEditors = $this->get('/_test/multi-editor-blade')->assertOk()->getContent();
    expect($withEditors)->toBeString();
    $html = (string) $withEditors;

    expect(substr_count($html, $cssUrl))->toBe(1)
        ->and(substr_count($html, $jsUrl))->toBe(1)
        ->and($html)->toContain('<link rel="stylesheet" href="'.$cssUrl.'" data-navigate-once />')
        ->and($html)->toContain('<script type="module" src="'.$jsUrl.'" data-navigate-once></script>')
        ->and(substr_count($html, '<esoboy-editor'))->toBe(3);

    Livewire::flushState();

    $withoutEditors = (string) $this->get('/_test/no-editor-blade')->assertOk()->getContent();
    expect($withoutEditors)
        ->not->toContain('editor.css')
        ->not->toContain('editor.js');
});

it('loads editor.css and editor.js only once across Livewire 4 initial, conditional, and subsequent renders', function (): void {
    $component = new class extends Component
    {
        public bool $showFirst = false;

        public bool $showSecond = false;

        public string $first = '';

        public string $second = '';

        public function openFirst(): void
        {
            $this->showFirst = true;
        }

        public function openSecond(): void
        {
            $this->showSecond = true;
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    @if ($showFirst)
                        <x-ui::editor id="lw-first" wire:model="first" input-type="html" output-type="html" />
                    @endif
                    @if ($showSecond)
                        <x-ui::editor id="lw-second" wire:model="second" input-type="html" output-type="html" />
                    @endif
                </div>
            BLADE;
        }
    };

    $cssUrl = EditorAssets::url('editor.css');
    $jsUrl = EditorAssets::url('editor.js');

    $test = Livewire::test($component::class);
    expect($test->snapshot['memo']['assets'] ?? [])->toBeEmpty();

    $test->call('openFirst');
    $assetKeys = $test->snapshot['memo']['assets'] ?? [];
    expect($assetKeys)->toHaveCount(1);
    $assetKey = (string) $assetKeys[0];

    $test->assertJsonCount(1, 'assets')
        ->assertJsonPath('assets.'.$assetKey, static fn (string $markup): bool => substr_count($markup, $cssUrl) === 1
            && substr_count($markup, $jsUrl) === 1
            && str_contains($markup, 'data-navigate-once'));

    // Adding a second editor later in the same Livewire session must not re-emit editor assets.
    $test->call('openSecond')
        ->assertJsonCount(0, 'assets');
    expect($test->snapshot['memo']['assets'] ?? [])->toBe([$assetKey]);
});

it('injects editor.css and editor.js into head exactly once on a full-page Livewire route with multiple editors', function (): void {
    $component = new class extends Component
    {
        public string $first = '<p>Alpha</p>';

        public string $second = '<p>Beta</p>';

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::editor id="page-lw-1" wire:model="first" input-type="html" output-type="html" />
                    <x-ui::editor id="page-lw-2" wire:model="second" input-type="html" output-type="html" />
                </div>
            BLADE;
        }
    };

    Livewire::component('test-multi-editor-page', $component::class);

    Route::get('/_test/multi-editor-livewire', fn () => response(Blade::render(<<<'BLADE'
        <!doctype html>
        <html>
        <head><title>Livewire Editors</title></head>
        <body>
            <livewire:test-multi-editor-page />
        </body>
        </html>
    BLADE)));

    $cssUrl = EditorAssets::url('editor.css');
    $jsUrl = EditorAssets::url('editor.js');

    $html = (string) $this->get('/_test/multi-editor-livewire')->assertOk()->getContent();

    expect(substr_count($html, $cssUrl))->toBe(1)
        ->and(substr_count($html, $jsUrl))->toBe(1)
        ->and(substr_count($html, '<esoboy-editor'))->toBe(2);
});

it('binds x-ui::editor natively with Livewire 4 wire:model and Field validation errors', function (): void {
    $component = new class extends Component
    {
        public string $body = '';

        public function save(): void
        {
            $this->validate([
                'body' => 'required',
            ]);
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::field name="body">
                        <x-ui::editor wire:model="body" input-type="markdown" output-type="markdown" />
                        <x-ui::field.error />
                    </x-ui::field>
                </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->call('save')
        ->assertHasErrors(['body'])
        ->assertSeeHtml('data-slot="editor"')
        ->assertSeeHtml('data-invalid')
        ->assertSeeHtml('aria-invalid="true"')
        ->assertSeeHtml('data-slot="field-error"');
});

it('renders initial value directly for Livewire 4 without old() repopulation or hidden inputs', function (): void {
    $session = session()->driver();
    $session->flashInput(['content' => '# Draft Title']);
    request()->setLaravelSession($session);

    $html = Blade::render('<x-ui::editor wire:model="content" input-type="markdown" output-type="markdown" value="# Initial" />');

    expect($html)
        ->toContain('initial-value="# Initial"')
        ->toContain('x-modelable="value"')
        ->not->toContain('# Draft Title')
        ->not->toContain('type="hidden"');
});

it('does not misclassify x-on:editor-upload-state as an upload handler and isolates inner editor change events', function (): void {
    $html = Blade::render('<x-ui::editor input-type="html" output-type="html" x-on:editor-upload-state="uploading = $event.detail.uploading" />');

    expect($html)
        ->toContain('x-on:change.stop')
        ->toContain('\u0022hasUploadListener\u0022:false');

    $withHandler = Blade::render('<x-ui::editor input-type="html" output-type="html" x-on:editor-upload.prevent="handle($event)" />');
    expect($withHandler)->toContain('\u0022hasUploadListener\u0022:true');
});

it('strictly requires explicit html or markdown input-type and output-type on x-ui::editor', function (): void {
    $assertInvalid = static function (string $blade, string $expectedMessage): void {
        try {
            Blade::render($blade);
            test()->fail('Expected InvalidArgumentException to be thrown.');
        } catch (Throwable $e) {
            $root = $e instanceof InvalidArgumentException ? $e : $e->getPrevious();
            expect($root)->toBeInstanceOf(InvalidArgumentException::class)
                ->and($root->getMessage())->toContain($expectedMessage);
        }
    };

    $assertInvalid(
        '<x-ui::editor />',
        'Missing required input-type. Expected one of: html, markdown.',
    );
    $assertInvalid(
        '<x-ui::editor output-type="html" />',
        'Missing required input-type. Expected one of: html, markdown.',
    );
    $assertInvalid(
        '<x-ui::editor input-type="auto" output-type="html" />',
        'Invalid input-type [auto]. Expected one of: html, markdown.',
    );
    $assertInvalid(
        '<x-ui::editor input-type="html" />',
        'Missing required output-type. Expected one of: html, markdown.',
    );
    $assertInvalid(
        '<x-ui::editor input-type="html" output-type="auto" />',
        'Invalid output-type [auto]. Expected one of: html, markdown.',
    );
    $assertInvalid(
        '<x-ui::editor input-type="markdown" output-type="json" />',
        'Invalid output-type [json]. Expected one of: html, markdown.',
    );
});
