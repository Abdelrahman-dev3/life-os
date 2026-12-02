<?php

use App\Http\Controllers\PwaController;
use App\Http\Controllers\Api\SubscriptionController;
use Illuminate\Support\Facades\Route;

Route::get('/sw.js', [PwaController::class, 'serviceWorker'])->name('pwa.service-worker');
Route::get('/manifest.webmanifest', [PwaController::class, 'manifest'])->name('pwa.manifest');
Route::get('/billing/urway/{trackId}/redirect', [SubscriptionController::class, 'redirectToUrway'])->whereUuid('trackId')->name('billing.urway-redirect');

Route::view('/{path?}', 'app')->where('path', '^(?!api/|build/|up$).*$')->name('spa');
