<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UserExampleState;
use App\Services\ExampleService;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExampleController extends Controller
{
    public function __construct(private ExampleService $examples) {}

    /** Lets the client offer the examples only once. */
    public function show(Request $request): JsonResponse
    {
        return response()->json(['initialized' => UserExampleState::where('user_id', $request->user()->id)->exists()]);
    }

    public function storeAll(Request $request): JsonResponse
    {
        return response()->json(['created' => $this->examples->initializeAll($request->user())]);
    }

    public function store(Request $request, string $section): JsonResponse
    {
        abort_unless(in_array($section, LifeOptions::EXAMPLE_SECTIONS, true), 404);

        return response()->json(['created' => $this->examples->initializeSection($request->user(), $section)]);
    }

    public function destroy(Request $request, string $section): JsonResponse
    {
        abort_unless(in_array($section, LifeOptions::EXAMPLE_SECTIONS, true), 404);

        return response()->json(['deleted' => $this->examples->clearSection($request->user(), $section)]);
    }
}
