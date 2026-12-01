<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TeamTest extends TestCase
{
    use RefreshDatabase;

    private Workspace $workspace;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->workspace = Workspace::factory()->create();
        $this->owner = User::find($this->workspace->owner_id);
    }

    private function member(string $role): User
    {
        $user = User::factory()->create();
        $this->workspace->members()->create(['user_id' => $user->id, 'role' => $role]);

        return $user;
    }

    private function invite(User $actor, string $email, string $role = 'editor'): string
    {
        return $this->actingAs($actor)->postJson('/api/v1/team/invitations', ['email' => $email, 'role' => $role])->assertCreated()->json('token');
    }

    public function test_invited_user_with_an_own_workspace_joins_the_team(): void
    {
        $guest = User::factory()->create();
        $this->actingAs($guest)->getJson('/api/v1/team')->assertJsonPath('currentRole', 'owner');
        $token = $this->invite($this->owner, $guest->email);

        $this->actingAs($guest)->postJson('/api/v1/team/invitations/accept', ['token' => $token])->assertOk();

        $this->getJson('/api/v1/team')->assertJsonPath('workspace.id', $this->workspace->id)->assertJsonPath('currentRole', 'editor');
        $this->postJson('/api/v1/team/invitations/accept', ['token' => $token])->assertUnprocessable();
    }

    public function test_an_invitation_only_works_for_the_invited_email(): void
    {
        $token = $this->invite($this->owner, 'invited@example.com');

        $this->actingAs(User::factory()->create())->postJson('/api/v1/team/invitations/accept', ['token' => $token])->assertForbidden();
    }

    public function test_expired_and_revoked_invitations_are_refused(): void
    {
        $guest = User::factory()->create();
        $expired = $this->invite($this->owner, $guest->email);
        $revoked = $this->invite($this->owner, $guest->email);
        $this->deleteJson('/api/v1/team/invitations/'.$this->workspace->invitations()->where('token', $revoked)->value('id'))->assertNoContent();
        $this->actingAs($guest)->postJson('/api/v1/team/invitations/accept', ['token' => $revoked])->assertUnprocessable();

        $this->travel(8)->days();

        $this->postJson('/api/v1/team/invitations/accept', ['token' => $expired])->assertUnprocessable();
    }

    public function test_owner_accepting_an_invitation_to_own_workspace_stays_owner(): void
    {
        $token = $this->invite($this->owner, $this->owner->email, 'viewer');
        $this->postJson('/api/v1/team/invitations/accept', ['token' => $token])->assertOk();

        $this->getJson('/api/v1/team')->assertJsonPath('currentRole', 'owner');
    }

    public function test_invitations_require_the_team_plan(): void
    {
        $this->workspace->update(['plan' => 'free']);

        $this->actingAs($this->owner)->postJson('/api/v1/team/invitations', ['email' => 'a@example.com', 'role' => 'editor'])->assertForbidden();
    }

    public function test_managers_cannot_create_or_change_managers(): void
    {
        $manager = $this->member('manager');
        $this->member('manager');
        $otherManager = $this->workspace->members()->latest('id')->first();
        $ownerMembership = $this->workspace->members()->where('role', 'owner')->first();

        $this->actingAs($manager)->postJson('/api/v1/team/invitations', ['email' => 'a@example.com', 'role' => 'manager'])->assertForbidden();
        $this->patchJson("/api/v1/team/members/{$otherManager->id}", ['role' => 'viewer'])->assertForbidden();
        $this->patchJson("/api/v1/team/members/{$ownerMembership->id}", ['role' => 'viewer'])->assertForbidden();
    }

    public function test_role_changes_are_audited(): void
    {
        $this->member('viewer');
        $membership = $this->workspace->members()->latest('id')->first();

        $this->actingAs($this->owner)->patchJson("/api/v1/team/members/{$membership->id}", ['role' => 'editor'])->assertNoContent();

        $this->assertDatabaseHas('audit_events', ['event_type' => 'member_role_changed', 'target_user_id' => $membership->user_id]);
    }

    public function test_viewers_cannot_manage_the_team_write_records_or_see_invitation_tokens(): void
    {
        $this->invite($this->owner, 'a@example.com');
        $this->actingAs($this->member('viewer'));

        $this->getJson('/api/v1/team')->assertJsonPath('invitations.0.token', null);
        $this->postJson('/api/v1/team/invitations', ['email' => 'b@example.com', 'role' => 'viewer'])->assertForbidden();
        $this->postJson('/api/v1/workspace/records', ['type' => 'task', 'title' => 'x'])->assertForbidden();
        $this->putJson('/api/v1/subscription/demo', ['plan' => 'free'])->assertForbidden();
    }

    public function test_editors_share_records_with_an_activity_trail(): void
    {
        $this->actingAs($this->member('editor'));
        $id = $this->postJson('/api/v1/workspace/records', ['type' => 'task', 'title' => 'خطة الإطلاق'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/workspace/records/{$id}", ['status' => 'completed'])->assertNoContent();

        $this->actingAs($this->owner)->getJson('/api/v1/workspace/records')
            ->assertJsonPath('records.0.status', 'completed')->assertJsonPath('activities.0.action', 'status_changed')->assertJsonPath('activities.0.metadata.status', 'completed');
        $this->actingAs(User::factory()->create())->patchJson("/api/v1/workspace/records/{$id}", ['status' => 'archived'])->assertForbidden();
    }

    public function test_demo_plan_change_is_available_to_the_owner_only_while_enabled(): void
    {
        $this->actingAs($this->owner)->putJson('/api/v1/subscription/demo', ['plan' => 'pro'])->assertJsonPath('plan', 'pro');

        config(['services.billing.demo' => false]);

        $this->putJson('/api/v1/subscription/demo', ['plan' => 'team'])->assertForbidden();
    }
}
