<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssistantController extends Controller
{
    public function __construct(private AssistantService $assistant) {}

    public function plan(Request $request): JsonResponse
    {
        $data = $request->validate(['command' => ['required', 'string', 'between:2,1200']]);

        return response()->json($this->assistant->interpret($data['command']));
    }

    public function execute(Request $request): JsonResponse
    {
        return response()->json($this->assistant->execute($request->user(), $request->validate(AssistantService::planRules())));
    }
}
