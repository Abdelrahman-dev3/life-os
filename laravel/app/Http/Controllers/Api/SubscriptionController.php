<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\WorkspaceMember;
use App\Services\WorkspaceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubscriptionController extends Controller
{
    public function __construct(private WorkspaceService $workspaces) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->subscription($this->workspaces->membership($request->user())));
    }

    /** Switches plans without payment, only while no payment provider is configured. */
    public function updateDemo(Request $request): JsonResponse
    {
        $data = $request->validate(['plan' => ['required', Rule::in(['free', 'pro', 'team'])]]);
        $membership = $this->workspaces->membership($request->user());
        abort_unless($membership->role === 'owner', 403, 'مالك المساحة فقط يمكنه تغيير الباقة.');
        abort_unless(config('services.billing.demo'), 403, 'تغيير الباقات التجريبي غير مفعّل.');

        $previousPlan = $membership->workspace->plan;
        $membership->workspace->update($data);
        $this->workspaces->audit($membership->workspace, $request->user(), 'subscription_plan_changed', ['fromPlan' => $previousPlan, 'toPlan' => $data['plan'], 'mode' => 'demo']);

        return response()->json($this->subscription($membership));
    }

    public function checkout(Request $request): JsonResponse
    {
        $data = $request->validate(['plan' => ['required', Rule::in(['pro', 'team'])]]);

        return response()->json(['ready' => false, 'plan' => $data['plan'], 'message' => 'بوابة الدفع غير مهيأة بعد.']);
    }

    /** @return array<string, mixed> */
    private function subscription(WorkspaceMember $membership): array
    {
        return ['workspaceId' => $membership->workspace_id, 'plan' => $membership->workspace->plan, 'checkoutAvailable' => false, 'mode' => config('services.billing.demo') ? 'demo' : 'manual'];
    }
}
