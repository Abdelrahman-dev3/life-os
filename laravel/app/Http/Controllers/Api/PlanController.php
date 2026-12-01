<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class PlanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return $this->json($request->user()->plans()->with('goals')->latest('updated_at')->get());
    }

    public function store(Request $request, LifeRecorder $recorder): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'horizon' => ['required', Rule::in(LifeOptions::HORIZONS)],
            'description' => ['nullable', 'string', 'max:5000'],
            'startAt' => ['nullable', 'date'],
            'targetAt' => ['nullable', 'date'],
        ]);

        return $this->created($recorder->createPlan($request->user(), $this->columns($data))->id);
    }

    public function update(Request $request, int $plan): Response
    {
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'status' => ['sometimes', Rule::in(LifeOptions::PLAN_STATUSES)],
            'progress' => ['sometimes', 'integer', 'between:0,100'],
            'startAt' => ['nullable', 'date'],
            'targetAt' => ['nullable', 'date'],
        ]);
        $request->user()->plans()->findOrFail($plan)->update($this->columns($data));

        return response()->noContent();
    }

    public function destroy(Request $request, int $plan): Response
    {
        $request->user()->plans()->findOrFail($plan)->delete();

        return response()->noContent();
    }
}
