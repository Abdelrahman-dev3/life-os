<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return $this->json($request->user()->projects()->with(['milestones', 'tasks'])->latest('updated_at')->get());
    }

    public function store(Request $request, LifeRecorder $recorder): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:255'], ...$this->rules()]);

        return $this->created($recorder->createProject($request->user(), $this->columns($data))->id);
    }

    public function update(Request $request, int $project): Response
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in(LifeOptions::PROJECT_STATUSES)],
            'progress' => ['sometimes', 'integer', 'between:0,100'],
            ...$this->rules(),
        ]);
        $request->user()->projects()->findOrFail($project)->update($this->columns($data));

        return response()->noContent();
    }

    public function destroy(Request $request, int $project): Response
    {
        $request->user()->projects()->findOrFail($project)->delete();

        return response()->noContent();
    }

    /** @return array<string, array<int, mixed>> */
    private function rules(): array
    {
        return [
            'code' => ['nullable', 'string', 'max:48'],
            'description' => ['nullable', 'string', 'max:5000'],
            'plannedStartAt' => ['nullable', 'date'],
            'plannedEndAt' => ['nullable', 'date'],
            'budgetCents' => ['nullable', 'integer', 'between:0,100000000000000'],
        ];
    }
}
