<?php

declare(strict_types=1);

namespace Esoboy\Ui;

use Esoboy\Ui\Support\FieldContext;
use Esoboy\Ui\Support\FieldContextStack;
use Esoboy\Ui\Support\UiAssets;
use Esoboy\Ui\View\Components\Field;
use Illuminate\Support\ServiceProvider;
use Illuminate\View\Compilers\BladeCompiler;

use function Livewire\on as livewireOn;

final class UiServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(FieldContextStack::class, static fn (): FieldContextStack => new FieldContextStack);

        $this->callAfterResolving('blade.compiler', static function (BladeCompiler $blade): void {
            $blade->component(Field::class, 'ui::field');
        });
    }

    public function boot(): void
    {
        $root = dirname(__DIR__);

        $this->loadViewsFrom($root.'/resources/views', 'ui');
        $this->loadTranslationsFrom($root.'/lang', 'ui');
        $this->loadRoutesFrom($root.'/routes/assets.php');

        if ($this->app->runningInConsole()) {
            $this->publishes(UiAssets::publishMap(), 'ui-assets');
            $this->publishes([
                $root.'/lang' => $this->app->langPath('vendor/ui'),
            ], 'ui-lang');
        }

        $this->app->terminating(static function (): void {
            FieldContext::flush();
        });

        if (function_exists('Livewire\\on')) {
            livewireOn('flush-state', static function (): void {
                FieldContext::flush();
            });

            livewireOn('request', static function (): void {
                FieldContext::resetIds();
            });
        }
    }
}
