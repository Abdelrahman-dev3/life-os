<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Workspace;
use App\Models\WorkspaceInvitation;
use App\Services\WorkspaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class InvitationController extends Controller
{
    public function __construct(private WorkspaceService $workspaces) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:255'], 'role' => ['required', Rule::in(['manager', 'editor', 'viewer'])]]);
        $user = $request->user();
        $membership = $this->workspaces->managerMembership($user);
        $workspace = $membership->workspace;
        $this->workspaces->assertRoleChange($membership->role, null, $data['role']);
        $this->assertHasRoom($workspace);

        $invitation = $workspace->invitations()->create([
            'email' => mb_strtolower($data['email']), 'role' => $data['role'], 'token' => Str::random(48), 'invited_by' => $user->id, 'expires_at' => now()->addDays(7),
        ]);
        $this->workspaces->audit($workspace, $user, 'invitation_created', ['email' => $invitation->email, 'role' => $invitation->role]);

        return response()->json(['id' => $invitation->id, 'token' => $invitation->token, 'expiresAt' => $invitation->expires_at], 201);
    }

    public function destroy(Request $request, int $invitation): Response
    {
        $membership = $this->workspaces->managerMembership($request->user());
        $invitation = $membership->workspace->invitations()->where('status', 'pending')->findOrFail($invitation);
        $invitation->update(['status' => 'revoked']);
        $this->workspaces->audit($membership->workspace, $request->user(), 'invitation_revoked', ['email' => $invitation->email, 'role' => $invitation->role]);

        return response()->noContent();
    }

    public function accept(Request $request): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string', 'between:24,96']]);
        $user = $request->user();

        $workspaceId = DB::transaction(function () use ($data, $user): int {
            $invitation = WorkspaceInvitation::where('token', $data['token'])->lockForUpdate()->first();
            abort_unless($invitation?->status === 'pending', 422, 'هذه الدعوة لم تعد متاحة.');
            abort_if($invitation->expires_at->isPast(), 422, 'انتهت صلاحية هذه الدعوة.');
            abort_unless(mb_strtolower($user->email) === $invitation->email, 403, 'سجّل الدخول بالبريد الذي استلم هذه الدعوة.');

            $workspace = Workspace::whereKey($invitation->workspace_id)->lockForUpdate()->firstOrFail();
            $member = $workspace->members()->where('user_id', $user->id)->first();

            if (! $member) {
                $this->assertHasRoom($workspace);
                $workspace->members()->create(['user_id' => $user->id, 'role' => $invitation->role]);
            } elseif ($member->role !== 'owner') {
                $member->update(['role' => $invitation->role]);
            }

            $invitation->update(['status' => 'accepted']);
            $this->workspaces->audit($workspace, $user, 'invitation_accepted', ['role' => $invitation->role], $user->id);

            return $workspace->id;
        });

        return response()->json(['workspaceId' => $workspaceId]);
    }

    private function assertHasRoom(Workspace $workspace): void
    {
        $entitlements = $this->workspaces->entitlements($this->workspaces->effectivePlan($workspace));
        abort_unless($entitlements['canInvite'], 403, 'دعوات الفريق متاحة ضمن باقة فريق.');
        abort_if($workspace->members()->count() >= $entitlements['maxMembers'], 422, 'بلغت المساحة الحد الأقصى للأعضاء.');
    }
}
