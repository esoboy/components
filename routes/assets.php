<?php

declare(strict_types=1);

use Esoboy\Ui\Support\EditorAssets;
use Illuminate\Support\Facades\Route;

Route::get('esoboy/ui/{file}/{version}', EditorAssets::class)->name('esoboy.ui.editor-asset');
