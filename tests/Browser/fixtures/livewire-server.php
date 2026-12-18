<?php

declare(strict_types=1);

use Esoboy\Ui\UiServiceProvider;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Livewire\Blaze\BlazeServiceProvider;
use Livewire\Component;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\Foundation\Application;

$root = dirname(__DIR__, 3);
require_once $root.'/vendor/autoload.php';

$uri = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';

if ($uri === '/_e2e/ui.css') {
    $cssPath = (string) (getenv('ESOBOY_E2E_CSS') ?: '');
    if ($cssPath !== '' && is_file($cssPath)) {
        header('Content-Type: text/css; charset=utf-8');
        readfile($cssPath);

        return true;
    }
    http_response_code(404);

    return true;
}

if ($uri === '/_e2e/ui.js') {
    $jsPath = $root.'/dist/ui.js';
    if (is_file($jsPath)) {
        header('Content-Type: text/javascript; charset=utf-8');
        readfile($jsPath);

        return true;
    }
    http_response_code(404);

    return true;
}

if ($uri === '/_e2e/health') {
    header('Content-Type: text/plain');
    echo 'ok';

    return true;
}

$compiledDir = (string) (getenv('ESOBOY_E2E_VIEWS') ?: sys_get_temp_dir().'/esoboy-ui-e2e-views');
if (! is_dir($compiledDir)) {
    mkdir($compiledDir, 0777, true);
}

$sessionDir = (string) (getenv('ESOBOY_E2E_SESSIONS') ?: sys_get_temp_dir().'/esoboy-ui-e2e-sessions');
if (! is_dir($sessionDir)) {
    mkdir($sessionDir, 0777, true);
}

$app = Application::create(options: [
    'extra' => [
        'providers' => [
            LivewireServiceProvider::class,
            BlazeServiceProvider::class,
            UiServiceProvider::class,
        ],
    ],
]);

$app['config']->set('app.key', 'base64:'.base64_encode(str_repeat('e', 32)));
$app['config']->set('app.debug', true);
$app['config']->set('app.locale', 'en');
$app['config']->set('view.compiled', $compiledDir);
$app['config']->set('session.driver', 'file');
$app['config']->set('session.files', $sessionDir);

final class E2ePlaygroundComponent extends Component
{
    public string $role = 'viewer';

    public string $plan = 'free';

    public int $volume = 30;

    public string $country = 'us';

    public bool $locked = true;

    public bool $showSignature = false;

    public function unlock(): void
    {
        $this->locked = false;
    }

    public function revealSignature(): void
    {
        $this->showSignature = true;
    }

    public function render(): string
    {
        return <<<'BLADE'
            <div style="padding: 24px; display: flex; flex-direction: column; gap: 20px; max-width: 560px;">
                <div id="e2e-state">
                    <span id="lw-role-out">{{ $role }}</span>
                    <span id="lw-plan-out">{{ $plan }}</span>
                    <span id="lw-volume-out">{{ $volume }}</span>
                    <span id="lw-country-out">{{ $country }}</span>
                </div>

                <x-ui::field name="role">
                    <x-ui::field.label>Role</x-ui::field.label>
                    <div id="wrap-select">
                        <x-ui::select wire:model.live="role">
                            <x-ui::select.option value="viewer">Viewer</x-ui::select.option>
                            <x-ui::select.option value="admin">Admin</x-ui::select.option>
                        </x-ui::select>
                    </div>
                </x-ui::field>

                <x-ui::field name="plan">
                    <x-ui::field.label>Plan</x-ui::field.label>
                    <div id="wrap-radio">
                        <x-ui::radio-group wire:model.live="plan">
                            <x-ui::radio-group.item id="lw-plan-free" value="free">Free</x-ui::radio-group.item>
                            <x-ui::radio-group.item id="lw-plan-pro" value="pro">Pro</x-ui::radio-group.item>
                        </x-ui::radio-group>
                    </div>
                </x-ui::field>

                <x-ui::field name="volume">
                    <x-ui::field.label>Volume</x-ui::field.label>
                    <div id="wrap-slider">
                        <x-ui::slider wire:model.live.blur="volume" :min="0" :max="100" :step="10" />
                    </div>
                </x-ui::field>
                <button id="blur-target" type="button">Blur Target</button>

                <div style="display: flex; gap: 12px; align-items: center;">
                    <div id="wrap-locked" style="width: 240px;">
                        <x-ui::select wire:model.live="country" :disabled="$locked">
                            <x-ui::select.option value="us">United States</x-ui::select.option>
                            <x-ui::select.option value="jp">Japan</x-ui::select.option>
                        </x-ui::select>
                    </div>
                    <button id="lw-unlock-btn" type="button" wire:click="unlock">Unlock</button>
                </div>

                <div>
                    <button id="lw-reveal-signature" type="button" wire:click="revealSignature">Reveal Signature</button>
                    @if ($showSignature)
                        <x-ui::signature id="lw-signature" />
                    @endif
                </div>

                <x-ui::dialog>
                    <x-ui::dialog.trigger>
                        <x-ui::button id="lw-open-dialog" type="button">Open Dialog</x-ui::button>
                    </x-ui::dialog.trigger>
                    <x-ui::dialog.content id="lw-dialog-content">
                        <x-ui::dialog.header>
                            <x-ui::dialog.title>Navigate Test</x-ui::dialog.title>
                        </x-ui::dialog.header>
                        <x-ui::dialog.body>
                            <a id="lw-nav-two" href="/page-two" wire:navigate>Go to Page Two</a>
                        </x-ui::dialog.body>
                    </x-ui::dialog.content>
                </x-ui::dialog>
            </div>
        BLADE;
    }
}

final class E2ePageTwoComponent extends Component
{
    public function render(): string
    {
        return <<<'BLADE'
            <div style="padding: 24px;">
                <h1 id="page-two-title">Page Two</h1>
                <a id="lw-nav-back" href="/playground" wire:navigate>Back to Playground</a>
            </div>
        BLADE;
    }
}

final class E2eSelectionComponent extends Component
{
    /** @var list<int|string> */
    public array $picked = [1];

    /** @var list<int|string> */
    public array $rows = [1, 9];

    public bool $second = false;

    public function replace(): void
    {
        $this->picked = [2];
        $this->second = true;
    }

    public function render(): string
    {
        return <<<'BLADE'
            <div>
                @php
                    $items = [
                        ['value' => 1, 'label' => $second ? 'New one' : 'Old one'],
                        ['value' => 2, 'label' => 'Two'],
                        ['value' => 3, 'label' => 'New locked', 'disabled' => true],
                        ['value' => 4, 'label' => 'Four'],
                    ];
                    $nodes = [['value' => 0, 'label' => 'All', 'children' => $items]];
                @endphp
                <button id="replace" wire:click="replace">Replace</button>
                <button id="save" wire:click="$refresh">Save</button>
                <output id="picked">{{ implode(',', $picked) }}</output>
                <output id="rows">{{ implode(',', $rows) }}</output>
                <x-ui::tree wire:model="picked" :options="$nodes" checkable default-expand-all />
                <x-ui::tree-select wire:model="picked" :options="$nodes" checkable default-expand-all />
                <x-ui::select wire:model="picked" multiple>
                    @foreach ($items as $item)
                        <x-ui::select.option :value="$item['value']">{{ $item['label'] }}</x-ui::select.option>
                    @endforeach
                </x-ui::select>
                <x-ui::combobox wire:model="picked" multiple>
                    @foreach ($items as $item)
                        <x-ui::combobox.option :value="$item['value']">{{ $item['label'] }}</x-ui::combobox.option>
                    @endforeach
                </x-ui::combobox>
                <x-ui::transfer wire:model="picked" :options="$items" searchable />
                <x-ui::data-table wire:model.live="rows">
                    <x-ui::data-table.table>
                        <x-ui::data-table.columns>
                            <x-ui::data-table.column-select />
                            <x-ui::data-table.column name="id">ID</x-ui::data-table.column>
                        </x-ui::data-table.columns>
                        <x-ui::data-table.rows>
                            @foreach ($second ? [9, 10] : [1, 2] as $row)
                                <x-ui::data-table.row :key="$row" wire:key="row-{{ $row }}">
                                    <x-ui::data-table.cell-select :value="$row" />
                                    <x-ui::data-table.cell name="id">{{ $row }}</x-ui::data-table.cell>
                                </x-ui::data-table.row>
                            @endforeach
                        </x-ui::data-table.rows>
                    </x-ui::data-table.table>
                </x-ui::data-table>
                <x-ui::calendar mode="range" :value="['2024-01-31']" min="2024-01-31" max="2024-03-01" />
                <a href="/page-two" wire:navigate id="leave">Next</a>
            </div>
        BLADE;
    }
}

Livewire::component('e2e-playground', E2ePlaygroundComponent::class);
Livewire::component('e2e-selection', E2eSelectionComponent::class);
Livewire::component('e2e-page-two', E2ePageTwoComponent::class);

$renderPage = static fn (string $tag): string => Blade::render(<<<BLADE
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Esoboy UI Livewire 4 E2E</title>
    <link rel="stylesheet" href="/_e2e/ui.css" />
    @livewireStyles
</head>
<body>
    {$tag}
    @livewireScripts
    <script type="module" src="/_e2e/ui.js" data-navigate-once></script>
</body>
</html>
BLADE);

Route::middleware('web')->group(static function () use ($renderPage): void {
    Route::get('/playground', static fn () => response($renderPage('<livewire:e2e-playground />')));
    Route::get('/selection', static fn () => response($renderPage('<livewire:e2e-selection />')));
    Route::get('/page-two', static fn () => response($renderPage('<livewire:e2e-page-two />')));
});

$kernel = $app->make(Kernel::class);
$request = Request::capture();
$response = $kernel->handle($request);
$response->send();
$kernel->terminate($request, $response);
