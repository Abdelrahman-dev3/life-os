<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        return $this->json([
            'tasks' => $user->tasks()->orderBy('completed')->latest('updated_at')->limit(8)->get(),
            'goals' => $user->goals()->latest('updated_at')->limit(4)->get(),
            'metrics' => $user->lifeMetrics()->get(),
            'activities' => $user->activityLogs()->latest('created_at')->latest('id')->limit(5)->get(),
        ]);
    }
}
