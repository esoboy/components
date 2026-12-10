<?php

declare(strict_types=1);

use Esoboy\Ui\Support\UiAssets;
use Illuminate\Support\Facades\Route;

Route::get('esoboy/ui/v/{version}/{file}', UiAssets::class)
    ->where('version', '[a-f0-9]{16,32}')
    ->where('file', '[a-zA-Z0-9._/-]+')
    ->name('esoboy.ui.editor-asset');
