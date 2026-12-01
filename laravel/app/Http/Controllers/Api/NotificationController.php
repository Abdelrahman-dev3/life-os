<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return $this->json($request->user()->lifeNotifications()->latest('created_at')->latest('id')->limit(40)->get());
    }

    public function markRead(Request $request, int $notification): Response
    {
        $request->user()->lifeNotifications()->findOrFail($notification)->update(['read_at' => now()]);

        return response()->noContent();
    }

    public function markAllRead(Request $request): Response
    {
        $request->user()->lifeNotifications()->whereNull('read_at')->update(['read_at' => now()]);

        return response()->noContent();
    }
}
