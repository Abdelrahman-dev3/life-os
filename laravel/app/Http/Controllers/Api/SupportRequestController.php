<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupportRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return $this->json($request->user()->supportRequests()->latest('updated_at')->get(['id', 'subject', 'status', 'created_at', 'updated_at']));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['subject' => ['required', 'string', 'between:3,180'], 'message' => ['required', 'string', 'between:10,5000']]);

        return $this->created($request->user()->supportRequests()->create($data)->id);
    }
}
