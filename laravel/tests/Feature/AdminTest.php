<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_regular_users_are_refused(): void
    {
        $this->actingAs(User::factory()->create());

        foreach (['overview', 'operations', 'support', 'audit'] as $path) {
            $this->getJson("/api/v1/admin/{$path}")->assertForbidden();
        }
    }

    public function test_admin_follows_up_support_requests(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)->postJson('/api/v1/support', ['subject' => 'مشكلة دخول', 'message' => 'لا أستطيع فتح صفحة المهام'])->assertCreated();
        $this->artisan('life:make-admin', ['email' => $customer->email])->assertSuccessful();
        $admin = $customer->refresh();

        $this->actingAs($admin)->getJson('/api/v1/admin/operations')->assertJsonPath('openSupportRequests', 1);
        $id = $this->getJson('/api/v1/admin/support')->assertJsonPath('0.userEmail', $customer->email)->json('0.id');
        $this->patchJson("/api/v1/admin/support/{$id}", ['status' => 'resolved'])->assertNoContent();

        $this->getJson('/api/v1/support')->assertJsonPath('0.status', 'resolved');
        $this->getJson('/api/v1/admin/overview')->assertJsonPath('metrics.users', 1);
        $this->getJson('/api/v1/admin/audit')->assertOk();
    }

    public function test_make_admin_fails_for_an_unknown_email(): void
    {
        $this->artisan('life:make-admin', ['email' => 'nobody@example.com'])->assertFailed();
    }
}
