<?php

declare(strict_types=1);

use Esoboy\Ui\Support\EditorAssets;
use Illuminate\Support\Facades\Route;

Route::get('esoboy/ui/{file}/{version}', EditorAssets::class)
    ->whereIn('file', ['editor.css', 'editor.js'])
    ->where('version', '[a-f0-9]{32}')
    ->name('esoboy.ui.editor-asset');
