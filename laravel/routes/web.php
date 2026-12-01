<?php

use App\Http\Controllers\PwaController;
use Illuminate\Support\Facades\Route;

Route::get('/sw.js', [PwaController::class, 'serviceWorker'])->name('pwa.service-worker');
Route::get('/manifest.webmanifest', [PwaController::class, 'manifest'])->name('pwa.manifest');

Route::view('/{path?}', 'app')->where('path', '^(?!api/|build/|up$).*$')->name('spa');
