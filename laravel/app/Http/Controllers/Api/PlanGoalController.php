<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class PlanGoalController extends Controller
{
    public function store(Request $request, int $plan): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'area' => ['sometimes', 'required', 'string', 'max:64'],
            'targetAt' => ['nullable', 'date'],
        ]);
        $goal = $request->user()->plans()->findOrFail($plan)->goals()->create([...$this->columns($data), 'user_id' => $request->user()->id]);

        return $this->created($goal->id);
    }

    public function update(Request $request, int $goal): Response
    {
        $data = $request->validate(['progress' => ['required', 'integer', 'between:0,100']]);
        $request->user()->planGoals()->findOrFail($goal)->update($data);

        return response()->noContent();
    }
}
