<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PrivacyController extends Controller
{
    public function export(Request $request): JsonResponse
    {
        $user = $request->user();

        return $this->json([
            'exported_at' => now(),
            'account' => $user->only(['id', 'name', 'email', 'created_at']),
            'tasks' => $user->tasks()->get(),
            'goals' => $user->goals()->get(),
            'plans' => $user->plans()->with('goals')->get(),
            'projects' => $user->projects()->with('milestones')->get(),
            'life_entries' => $user->lifeEntries()->get(),
            'life_metrics' => $user->lifeMetrics()->get(),
            'preferences' => $user->preferences(),
            'privacy_requests' => $user->privacyRequests()->get(),
            'support_requests' => $user->supportRequests()->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['type' => ['required', Rule::in(['export', 'deletion'])]]);
        $privacyRequest = $request->user()->privacyRequests()->firstOrCreate([...$data, 'status' => 'pending']);

        return response()->json(['id' => $privacyRequest->id, 'reused' => ! $privacyRequest->wasRecentlyCreated]);
    }
}
