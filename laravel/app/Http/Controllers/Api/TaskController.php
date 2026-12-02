<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function __construct(private LifeRecorder $recorder) {}

    public function index(Request $request): JsonResponse
    {
        if ($this->recorder->refreshRecurringTasks($request->user()) > 0) {
            $request->user()->tasks()->where('status', 'pending')->orderBy('board_position')->orderByDesc('id')->first()?->update(['board_position' => 0]);
        }

        return $this->json($request->user()->tasks()->orderBy('completed')->latest('updated_at')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['title' => ['required', 'string', 'max:255'], ...$this->rules($request)]);

        return $this->created($this->recorder->createTask($request->user(), $this->columns($data))->id);
    }

    public function update(Request $request, int $task): Response
    {
        $data = $request->validate(['title' => ['sometimes', 'required', 'string', 'max:255'], ...$this->rules($request)]);
        $this->recorder->updateTask($request->user(), $request->user()->tasks()->findOrFail($task), $this->columns($data));

        return response()->noContent();
    }

    public function destroy(Request $request, int $task): Response
    {
        $request->user()->tasks()->findOrFail($task)->delete();

        return response()->noContent();
    }

    /** @return array<string, array<int, mixed>> */
    private function rules(Request $request): array
    {
        return [
            'description' => ['nullable', 'string', 'max:5000'],
            'category' => ['sometimes', Rule::in(LifeOptions::TASK_AREAS)],
            'priority' => ['sometimes', Rule::in(LifeOptions::PRIORITIES)],
            'status' => ['sometimes', Rule::in(LifeOptions::TASK_STATUSES)],
            'cadence' => ['sometimes', Rule::in(LifeOptions::CADENCES)],
            'boardPosition' => ['sometimes', 'integer', 'min:0'],
            'projectId' => ['nullable', 'integer', Rule::exists('personal_projects', 'id')->where('user_id', $request->user()->id)],
            'dueAt' => ['nullable', 'date'],
        ];
    }
}
