<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class GoalController extends Controller
{
    public function __construct(private LifeRecorder $recorder) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'area' => ['sometimes', Rule::in([...LifeOptions::LIFE_AREAS, 'personal'])],
            'targetDate' => ['nullable', 'date'],
        ]);

        return $this->created($this->recorder->createGoal($request->user(), $this->columns($data))->id);
    }

    public function update(Request $request, int $goal): Response
    {
        $data = $request->validate(['progress' => ['required', 'integer', 'between:0,100']]);
        $goal = $request->user()->goals()->findOrFail($goal);
        $goal->update($data);
        $this->recorder->log($request->user(), 'planning', "Updated goal progress: {$goal->title}");

        return response()->noContent();
    }
}
