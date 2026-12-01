<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditEvent;
use App\Models\LifeEntry;
use App\Models\PrivacyRequest;
use App\Models\ProductEvent;
use App\Models\SupportRequest;
use App\Models\Task;
use App\Models\User;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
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
