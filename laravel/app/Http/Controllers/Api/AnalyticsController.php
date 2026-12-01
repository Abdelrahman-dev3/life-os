<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\LifeOptions;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class AnalyticsController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'modules' => ['sometimes', 'array', 'max:14'],
            'modules.*' => [Rule::in(LifeOptions::MODULES)],
            'taskStatuses' => ['sometimes', 'array', 'max:4'],
            'taskStatuses.*' => [Rule::in(LifeOptions::TASK_STATUSES)],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'sort' => ['nullable', Rule::in(['progress_desc', 'progress_asc', 'count_desc', 'recent'])],
        ]);
        $user = $request->user();
        $inRange = fn (HasMany $query): HasMany => $query
            ->when($filters['from'] ?? null, fn ($query, string $from) => $query->where('updated_at', '>=', Carbon::parse($from)->utc()))
            ->when($filters['to'] ?? null, fn ($query, string $to) => $query->where('updated_at', '<=', Carbon::parse($to)->utc()));
        $statusCounts = fn (HasMany $query): array => $inRange($query)->toBase()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status')->map(fn ($total): int => (int) $total)->all();

        $modules = $inRange($user->lifeEntries())
            ->when($filters['modules'] ?? null, fn ($query, array $modules) => $query->whereIn('module', $modules))
            ->toBase()
            ->selectRaw("module, count(*) as total, sum(case when status = 'completed' then 1 else 0 end) as completed, avg(progress) as average, max(updated_at) as latest")
            ->groupBy('module')->get()
            ->map(fn (object $row): array => ['module' => $row->module, 'count' => (int) $row->total, 'completed' => (int) $row->completed, 'progress' => (int) round((float) $row->average), 'updatedAt' => Carbon::parse($row->latest)->toJSON()]);
        $modules = match ($filters['sort'] ?? 'progress_desc') {
            'progress_asc' => $modules->sortBy('progress'),
            'count_desc' => $modules->sortByDesc('count'),
            'recent' => $modules->sortByDesc('updatedAt'),
            default => $modules->sortByDesc('progress'),
        };
        $tasks = $statusCounts($user->tasks()->when($filters['taskStatuses'] ?? null, fn ($query, array $statuses) => $query->whereIn('status', $statuses)));
        $plans = $statusCounts($user->plans());
        $projects = $statusCounts($user->projects());

        return response()->json([
            'modules' => $modules->values(),
            'taskMetrics' => ['total' => array_sum($tasks), 'completed' => $tasks['completed'] ?? 0, 'inProgress' => $tasks['in_progress'] ?? 0, 'review' => $tasks['review'] ?? 0],
            'planMetrics' => ['total' => array_sum($plans), 'completed' => $plans['completed'] ?? 0],
            'projectMetrics' => ['total' => array_sum($projects), 'completed' => $projects['done'] ?? 0],
        ]);
    }
}
