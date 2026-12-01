<?php

use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        using: function (): void {
            // The SPA shares the session cookie, so the API runs on the web stack (session + CSRF).
            Route::middleware(['web', 'throttle:life-api'])->prefix('api/v1')->name('api.')->group(base_path('routes/api.php'));
            Route::get('up', fn () => response('OK'))->name('health');
            Route::middleware('web')->group(base_path('routes/web.php'));
        },
        commands: __DIR__.'/../routes/console.php',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(SecurityHeaders::class);
        $middleware->alias(['admin' => EnsureUserIsAdmin::class]);
        $middleware->redirectGuestsTo('/account');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) {
            $message = match ($exception->getStatusCode()) {
                404 => 'العنصر المطلوب غير موجود.',
                429 => 'طلبات كثيرة خلال وقت قصير. انتظر قليلًا ثم أعد المحاولة.',
                default => null,
            };

            if ($message && $request->is('api/*')) {
                return response()->json(['message' => $message], $exception->getStatusCode(), $exception->getHeaders());
            }
        });
    })->create();
