<?php

use App\Http\Controllers\MediaWebController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/media', [MediaWebController::class, 'index'])->name('media.index');
