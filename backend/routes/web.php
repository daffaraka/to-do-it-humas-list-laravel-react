<?php

use App\Http\Controllers\PublicFileController;
use Illuminate\Support\Facades\Route;

Route::get('/files/{path}', [PublicFileController::class, 'show'])->where('path', '.*');

Route::get('/{any?}', function () {
    return file_get_contents(public_path('index.html'));
})->where('any', '.*');
