<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\WorkspaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class TeamController extends Controller
{
    public function __construct(private WorkspaceService $workspaces) {}

    public function show(Request $request): JsonResponse
    {
        $membership = $this->workspaces->membership($request->user());
        $workspace = $membership->workspace;
        $canManage = in_array($membership->role, ['owner', 'manager'], true);
        $invitations = $workspace->invitations()->where('status', 'pending')->where('expires_at', '>', now())->latest('id')->get();

        return $this->json([
            'workspace' => $this->workspaces->summary($workspace),
            'current_role' => $membership->role,
            'members' => $workspace->members()->with('user:id,name,email')->latest('id')->get()->map(fn ($member): array => [
                'id' => $member->id, 'user_id' => $member->user_id, 'name' => $member->user?->name, 'email' => $member->user?->email, 'role' => $member->role, 'joined_at' => $member->created_at,
            ]),
            'invitations' => $invitations->map(fn ($invitation): array => [
                ...$invitation->only(['id', 'email', 'role', 'expires_at', 'created_at']),
                'token' => $canManage ? $invitation->token : null,
            ]),
        ]);
    }

    public function updateMember(Request $request, int $member): Response
    {
        $data = $request->validate(['role' => ['required', Rule::in(['manager', 'editor', 'viewer'])]]);
        $membership = $this->workspaces->managerMembership($request->user());
        $member = $membership->workspace->members()->findOrFail($member);
        $this->workspaces->assertRoleChange($membership->role, $member->role, $data['role']);

        $previousRole = $member->role;
        $member->update($data);
        $this->workspaces->audit($membership->workspace, $request->user(), 'member_role_changed', ['fromRole' => $previousRole, 'toRole' => $data['role']], $member->user_id);

        return response()->noContent();
    }
}
