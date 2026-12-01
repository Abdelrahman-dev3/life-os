<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Model::preventLazyLoading(! $this->app->isProduction());

        ResetPassword::createUrlUsing(fn (User $user, string $token): string => url('/reset-password').'?'.http_build_query(['token' => $token, 'email' => $user->email]));

        RateLimiter::for('life-api', fn (Request $request): Limit => Limit::perMinute(240)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('login', fn (Request $request): array => [
            Limit::perMinute(5)->by(Str::transliterate(Str::lower((string) $request->input('email'))).'|'.$request->ip()),
            Limit::perMinute(30)->by('login-ip|'.$request->ip()),
        ]);
        RateLimiter::for('account', fn (Request $request): Limit => Limit::perMinute(10)->by('account|'.$request->ip()));
        RateLimiter::for('assistant', fn (Request $request): Limit => Limit::perMinute(15)->by('assistant|'.$request->user()?->id));
    }
}
