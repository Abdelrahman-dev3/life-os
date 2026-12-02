<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Models\LifeEntry;
use App\Models\PrivacyRequest;
use App\Models\ProductEvent;
use App\Models\SupportRequest;
use App\Models\SubscriptionPlan;
use App\Models\Task;
use App\Models\User;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function plans(): JsonResponse
    {
        return $this->json(SubscriptionPlan::orderBy('sort_order')->orderBy('id')->get());
    }

    public function storePlan(Request $request): JsonResponse
    {
        $data = $request->validate([
            'key' => ['required', 'string', 'min:2', 'max:16', 'regex:/^[a-z][a-z0-9_-]*$/', 'unique:subscription_plans,key'],
            'name' => ['required', 'string', 'max:64'],
            'description' => ['nullable', 'string', 'max:255'],
            'priceMinor' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'currency' => ['required', 'string', Rule::in([config('services.billing.urway.currency', 'SAR')])],
            'periodMonths' => ['required', 'integer', 'min:1', 'max:24'],
            'features' => ['present', 'array', 'max:10'],
            'features.*' => ['required', 'string', 'max:120'],
            'maxMembers' => ['required', 'integer', 'min:1', 'max:250'],
            'maxSharedRecords' => ['required', 'integer', 'min:0', 'max:100000'],
            'active' => ['required', 'boolean'],
            'sortOrder' => ['required', 'integer', 'min:0', 'max:10000'],
        ]);
        abort_if($data['priceMinor'] === 0, 422, 'الباقة المجانية موجودة مسبقًا؛ يجب أن يكون سعر الباقة الجديدة أكبر من صفر.');

        $plan = SubscriptionPlan::create($this->planColumns($data));

        return $this->json($plan->refresh())->setStatusCode(201);
    }

    public function updatePlan(Request $request, SubscriptionPlan $subscriptionPlan): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:64'],
            'description' => ['nullable', 'string', 'max:255'],
            'priceMinor' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'currency' => ['required', 'string', Rule::in([config('services.billing.urway.currency', 'SAR')])],
            'periodMonths' => ['required', 'integer', 'min:1', 'max:24'],
            'features' => ['present', 'array', 'max:10'],
            'features.*' => ['required', 'string', 'max:120'],
            'maxMembers' => ['required', 'integer', 'min:1', 'max:250'],
            'maxSharedRecords' => ['required', 'integer', 'min:0', 'max:100000'],
            'active' => ['required', 'boolean'],
            'sortOrder' => ['required', 'integer', 'min:0', 'max:10000'],
        ]);
        abort_if($subscriptionPlan->key === 'free' && ($data['priceMinor'] !== 0 || ! $data['active']), 422, 'لا يمكن تعطيل الباقة المجانية أو تغيير سعرها.');
        abort_if($subscriptionPlan->key !== 'free' && $data['priceMinor'] === 0, 422, 'سعر الباقة المدفوعة يجب أن يكون أكبر من صفر.');

        $subscriptionPlan->update($this->planColumns($data));

        return $this->json($subscriptionPlan->refresh());
    }

    /** @param array<string, mixed> $data @return array<string, mixed> */
    private function planColumns(array $data): array
    {
        return [
            'name' => $data['name'],
            'description' => $data['description'] ?? '',
            'price_minor' => $data['priceMinor'],
            'currency' => strtoupper($data['currency']),
            'period_months' => $data['periodMonths'],
            'features' => $data['features'],
            'max_members' => $data['maxMembers'],
            'max_shared_records' => $data['maxSharedRecords'],
            'active' => $data['active'],
            'sort_order' => $data['sortOrder'],
        ];
    }

    public function overview(): JsonResponse
    {
        return $this->json([
            'metrics' => ['users' => User::count(), 'tasks' => Task::count(), 'records' => LifeEntry::count(), 'completed_tasks' => Task::where('completed', true)->count()],
            'users' => User::latest('last_signed_in_at')->limit(10)->get(['id', 'name', 'email', 'role', 'created_at', 'last_signed_in_at']),
        ]);
    }

    public function operations(): JsonResponse
    {
        return $this->json([
            'pending_privacy_requests' => PrivacyRequest::where('status', 'pending')->count(),
            'open_support_requests' => SupportRequest::where('status', '!=', 'resolved')->count(),
            'consented_product_events' => ProductEvent::count(),
            'latest_events' => ProductEvent::latest('created_at')->limit(8)->get(['event_type', 'created_at']),
        ]);
    }

    public function support(): JsonResponse
    {
        return $this->json(SupportRequest::with('user:id,name,email')->latest('updated_at')->limit(100)->get()->map(fn (SupportRequest $supportRequest): array => [
            ...$supportRequest->only(['id', 'subject', 'message', 'status', 'created_at', 'updated_at']),
            'user_name' => $supportRequest->user?->name,
            'user_email' => $supportRequest->user?->email,
        ]));
    }

    public function updateSupport(Request $request, SupportRequest $supportRequest): Response
    {
        $supportRequest->update($request->validate(['status' => ['required', Rule::in(LifeOptions::SUPPORT_STATUSES)]]));

        return response()->noContent();
    }

    public function audit(): JsonResponse
    {
        return $this->json(AuditEvent::with(['actor:id,name,email', 'target:id,name,email'])->latest('created_at')->latest('id')->limit(80)->get());
    }
}
