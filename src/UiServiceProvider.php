<?php

declare(strict_types=1);

namespace Esoboy\Ui;

use Esoboy\Ui\Support\EditorAssets;
use Esoboy\Ui\Support\FieldContext;
use Esoboy\Ui\View\Components\Field;
use Illuminate\Support\ServiceProvider;
use Illuminate\View\Compilers\BladeCompiler;

final class UiServiceProvider extends ServiceProvider
{
    public function register(): void
    {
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
        $this->publishes([
            EditorAssets::path('editor.css') => public_path(EditorAssets::PUBLIC_DIRECTORY.'/editor.css'),
            EditorAssets::path('editor.js') => public_path(EditorAssets::PUBLIC_DIRECTORY.'/editor.js'),
        ], 'ui-assets');

        $this->app->terminating(static function (): void {
            FieldContext::flush();
        });
    }
}
