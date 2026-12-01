<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LifeRecorder;
use App\Support\LifeOptions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class LifeEntryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['module' => ['required', Rule::in(LifeOptions::MODULES)]]);

        return $this->json($request->user()->lifeEntries()->where('module', $data['module'])->latest('updated_at')->get());
    }

    public function summary(Request $request): JsonResponse
    {
        $rows = $request->user()->lifeEntries()->toBase()
            ->selectRaw("module, count(*) as total, sum(case when status = 'completed' then 1 else 0 end) as completed, sum(progress) as progress_sum")
            ->groupBy('module')->get();

        return response()->json((object) $rows->mapWithKeys(fn (object $row): array => [$row->module => [
            'count' => (int) $row->total, 'completed' => (int) $row->completed, 'totalProgress' => (int) $row->progress_sum,
        ]])->all());
    }

    public function store(Request $request, LifeRecorder $recorder): JsonResponse
    {
        $data = $request->validate([
            'module' => ['required', Rule::in(LifeOptions::MODULES)],
            'title' => ['required', 'string', 'max:255'],
            ...$this->rules(),
        ]);

        return $this->created($recorder->createEntry($request->user(), $this->columns($data))->id);
    }

    public function update(Request $request, int $entry): Response
    {
        $data = $request->validate(['title' => ['sometimes', 'required', 'string', 'max:255'], ...$this->rules()]);
        $request->user()->lifeEntries()->findOrFail($entry)->update($this->columns($data));

        return response()->noContent();
    }

    public function destroy(Request $request, int $entry): Response
    {
        $request->user()->lifeEntries()->findOrFail($entry)->delete();

        return response()->noContent();
    }

    /** @return array<string, array<int, mixed>> */
    private function rules(): array
    {
        return [
            'kind' => ['sometimes', 'required', 'string', 'max:64'],
            'category' => ['sometimes', 'required', 'string', 'max:64'],
            'cadence' => ['sometimes', Rule::in(LifeOptions::CADENCES)],
            'description' => ['nullable', 'string', 'max:5000'],
            'status' => ['sometimes', Rule::in(LifeOptions::ENTRY_STATUSES)],
            'priority' => ['sometimes', Rule::in(LifeOptions::PRIORITIES)],
            'progress' => ['sometimes', 'integer', 'between:0,100'],
            'value' => ['nullable', 'integer', 'between:-2147483648,2147483647'],
            'targetValue' => ['nullable', 'integer', 'between:-2147483648,2147483647'],
            'amountCents' => ['nullable', 'integer', 'between:-100000000000000,100000000000000'],
            'tags' => ['sometimes', 'array', 'max:12'],
            'tags.*' => ['required', 'string', 'max:48'],
            'isPrivate' => ['sometimes', 'boolean'],
            'occurredAt' => ['nullable', 'date'],
        ];
    }
}
