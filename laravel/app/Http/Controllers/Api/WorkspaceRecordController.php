<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Services\WorkspaceService;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class WorkspaceRecordController extends Controller
{
    public function __construct(private WorkspaceService $workspaces, private LifeRecorder $recorder) {}

    public function index(Request $request): JsonResponse
    {
        $membership = $this->workspaces->membership($request->user());
        $workspace = $membership->workspace;
        $activities = $workspace->activities()->with('actor:id,name,email')->latest('created_at')->latest('id')->limit(20)->get();

        return $this->json([
            'workspace' => $this->workspaces->summary($workspace),
            'role' => $membership->role,
            'records' => $workspace->records()->latest('updated_at')->get(),
            'activities' => $activities->map(fn ($activity): array => [
                ...$activity->only(['id', 'record_id', 'action', 'metadata', 'created_at']),
                'actor_name' => $activity->actor?->name,
                'actor_email' => $activity->actor?->email,
            ]),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(['task', 'goal', 'project', 'note'])],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'status' => ['sometimes', Rule::in(LifeOptions::ENTRY_STATUSES)],
            'priority' => ['sometimes', Rule::in(LifeOptions::PRIORITIES)],
            'dueAt' => ['nullable', 'date'],
        ]);
        $user = $request->user();
        $membership = $this->workspaces->membership($user);
        $this->workspaces->assertCanWrite($membership);
        $workspace = $membership->workspace;

        $record = DB::transaction(function () use ($workspace, $user, $data) {
            $workspace->newQuery()->whereKey($workspace->id)->lockForUpdate()->first();
            abort_if($workspace->records()->count() >= $this->workspaces->entitlements($this->workspaces->effectivePlan($workspace))['maxSharedRecords'], 422, 'بلغت الحد الأقصى للسجلات المشتركة.');
            $record = $workspace->records()->create([...$this->columns($data), 'created_by_user_id' => $user->id]);
            $workspace->activities()->create(['record_id' => $record->id, 'actor_user_id' => $user->id, 'action' => 'created', 'metadata' => ['type' => $record->type]]);

            return $record;
        });
        $this->recorder->track($user, 'workspace_record_created', ['workspaceId' => $workspace->id, 'type' => $record->type]);

        return $this->created($record->id);
    }

    public function update(Request $request, int $record): Response
    {
        $data = $request->validate(['status' => ['required', Rule::in(LifeOptions::ENTRY_STATUSES)]]);
        $user = $request->user();
        $membership = $this->workspaces->membership($user);
        $this->workspaces->assertCanWrite($membership);
        $workspace = $membership->workspace;

        $workspace->records()->findOrFail($record)->update($data);
        $workspace->activities()->create(['record_id' => $record, 'actor_user_id' => $user->id, 'action' => 'status_changed', 'metadata' => $data]);
        $this->recorder->track($user, 'workspace_record_status_changed', ['workspaceId' => $workspace->id, 'recordId' => $record, 'status' => $data['status']]);

        return response()->noContent();
    }

    public function entitlements(Request $request): JsonResponse
    {
        $membership = $this->workspaces->membership($request->user());

        $plan = $this->workspaces->effectivePlan($membership->workspace);

        return $this->json(['workspaceId' => $membership->workspace_id, 'role' => $membership->role, 'plan' => $plan, ...$this->workspaces->entitlements($plan)]);
    }
}
