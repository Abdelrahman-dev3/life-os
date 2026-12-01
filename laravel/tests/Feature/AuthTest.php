<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_a_regular_account_and_signs_in(): void
    {
        $this->postJson('/api/v1/auth/register', ['name' => 'سارة', 'email' => 'sara@example.com', 'password' => 'secret-pass', 'password_confirmation' => 'secret-pass', 'role' => 'admin'])
            ->assertCreated()->assertJsonPath('user.role', 'user')->assertJsonMissingPath('user.password');

        $this->assertAuthenticatedAs(User::sole());
    }

    public function test_registration_rejects_an_email_already_in_use(): void
    {
        User::factory()->create(['email' => 'sara@example.com']);

        $this->postJson('/api/v1/auth/register', ['name' => 'سارة', 'email' => 'sara@example.com', 'password' => 'secret-pass', 'password_confirmation' => 'secret-pass'])
            ->assertJsonValidationErrors('email');
    }

    public function test_login_accepts_the_right_password_and_logout_ends_the_session(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/v1/auth/login', ['email' => strtoupper($user->email), 'password' => 'password'])->assertOk()->assertJsonPath('user.id', $user->id);
        $this->assertNotNull($user->refresh()->last_signed_in_at);

        $this->postJson('/api/v1/auth/logout')->assertOk();
        $this->assertGuest();
    }

    public function test_login_is_throttled_after_repeated_failures(): void
    {
        $user = User::factory()->create();

        foreach (range(1, 5) as $ignored) {
            $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'wrong'])->assertUnprocessable();
        }

        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'password'])->assertTooManyRequests();
        $this->assertGuest();
    }

    public function test_password_can_be_reset_with_the_emailed_token(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $this->postJson('/api/v1/auth/forgot-password', ['email' => $user->email])->assertOk();
        $token = Notification::sent($user, ResetPassword::class)->sole()->token;

        $this->postJson('/api/v1/auth/reset-password', ['token' => $token, 'email' => $user->email, 'password' => 'brand-new-pass', 'password_confirmation' => 'brand-new-pass'])->assertOk();

        $this->assertTrue(Hash::check('brand-new-pass', $user->refresh()->password));
    }

    public function test_forgot_password_does_not_reveal_whether_an_account_exists(): void
    {
        $this->postJson('/api/v1/auth/forgot-password', ['email' => 'nobody@example.com'])->assertOk();
    }

    /** @return array<string, array{string}> */
    public static function protectedPaths(): array
    {
        return collect(['dashboard', 'analytics', 'tasks', 'life/summary', 'plans', 'projects', 'workspace/records', 'team', 'subscription', 'preferences', 'privacy/export', 'notifications', 'examples', 'support', 'admin/overview'])
            ->mapWithKeys(fn (string $path): array => [$path => [$path]])->all();
    }

    #[DataProvider('protectedPaths')]
    public function test_guests_cannot_read_private_data(string $path): void
    {
        $this->getJson("/api/v1/{$path}")->assertUnauthorized();
    }
}
