<?php

namespace App\Services;

use App\Models\AuditEvent;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceMember;
use App\Models\SubscriptionPlan;
use Illuminate\Support\Facades\DB;

class WorkspaceService
{
    /**
     * The membership the user currently works in: the most recently joined one,
     * creating a personal workspace on first use.
     */
    public function membership(User $user): WorkspaceMember
    {
        $find = fn (): ?WorkspaceMember => WorkspaceMember::with('workspace')->where('user_id', $user->id)->latest('id')->first();

        return $find() ?? DB::transaction(function () use ($user, $find): WorkspaceMember {
            User::whereKey($user->id)->lockForUpdate()->first();

            if ($existing = $find()) {
                return $existing;
            }

            $workspace = Workspace::create(['owner_id' => $user->id, 'name' => "{$user->name} — LIFE OS", 'plan' => 'free']);
            $workspace->members()->create(['user_id' => $user->id, 'role' => 'owner']);

            return $find();
        });
    }

    public function managerMembership(User $user): WorkspaceMember
    {
        $membership = $this->membership($user);
        abort_unless(in_array($membership->role, ['owner', 'manager'], true), 403, 'ليست لديك صلاحية إدارة هذا الفريق.');

        return $membership;
    }

    /** @return array{canInvite: bool, canCreateSharedRecords: bool, maxMembers: int, maxSharedRecords: int} */
    public function entitlements(string $plan): array
    {
        $subscriptionPlan = SubscriptionPlan::where('key', $plan)->first();
        $maxMembers = $subscriptionPlan?->max_members ?? ($plan === 'team' ? 25 : 1);
        $maxSharedRecords = $subscriptionPlan?->max_shared_records ?? ($plan === 'team' ? 5000 : 0);

        return [
            'canInvite' => $maxMembers > 1,
            'canCreateSharedRecords' => $maxSharedRecords > 0,
            'maxMembers' => $maxMembers,
            'maxSharedRecords' => $maxSharedRecords,
        ];
    }

    public function effectivePlan(Workspace $workspace): string
    {
        return $workspace->plan_expires_at && $workspace->plan_expires_at->isPast() ? 'free' : $workspace->plan;
    }

    /** @return array<string, mixed> */
    public function summary(Workspace $workspace): array
    {
        return [...$workspace->only(['id', 'name', 'owner_id']), 'plan' => $this->effectivePlan($workspace)];
    }

    public function assertCanWrite(WorkspaceMember $membership): void
    {
        abort_if($membership->role === 'viewer', 403, 'ليست لديك صلاحية تعديل السجلات المشتركة.');
        abort_unless($this->entitlements($this->effectivePlan($membership->workspace))['canCreateSharedRecords'], 403, 'السجلات المشتركة متاحة ضمن باقة فريق.');
    }

    /** Managers run editors and viewers; only the owner touches the manager role. */
    public function assertRoleChange(string $actorRole, ?string $currentRole, string $nextRole): void
    {
        abort_if($currentRole === 'owner', 403, 'لا يمكن تغيير دور مالك المساحة.');
        abort_if($actorRole === 'manager' && ($currentRole === 'manager' || $nextRole === 'manager'), 403, 'مالك المساحة فقط يدير المديرين.');
    }

    /** @param array<string, mixed> $metadata */
    public function audit(Workspace $workspace, User $actor, string $eventType, array $metadata, ?int $targetUserId = null): void
    {
        AuditEvent::create(['workspace_id' => $workspace->id, 'actor_user_id' => $actor->id, 'target_user_id' => $targetUserId, 'event_type' => $eventType, 'metadata' => $metadata]);
    }
}
