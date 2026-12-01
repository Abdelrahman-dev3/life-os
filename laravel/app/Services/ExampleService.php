<?php

namespace App\Services;

use App\Models\LifeEntry;
use App\Models\LifePlan;
use App\Models\PersonalProject;
use App\Models\Task;
use App\Models\User;
use App\Models\UserExampleState;
use App\Support\LifeOptions;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class ExampleService
{
    public function __construct(private LifeRecorder $recorder) {}

    public function initializeAll(User $user): int
    {
        return DB::transaction(function () use ($user): int {
            $created = array_sum(array_map(fn (string $section): int => $this->insertSection($user, $section), LifeOptions::EXAMPLE_SECTIONS));

            if ($created > 0) {
                $this->recorder->notify($user, 'system', 'أمثلة بداية جاهزة', 'أُضيفت أمثلة قابلة للتعديل داخل أقسامك.', '/app');
            }

            return $created;
        });
    }

    public function initializeSection(User $user, string $section): int
    {
        return DB::transaction(function () use ($user, $section): int {
            $created = $this->insertSection($user, $section);

            if ($created > 0) {
                $this->recorder->notify($user, 'system', 'أمثلة بداية جاهزة', 'أُضيفت أمثلة قابلة للتعديل داخل هذا القسم فقط.', LifeOptions::modulePath($section));
            }

            return $created;
        });
    }

    public function clearSection(User $user, string $section): int
    {
        $query = match ($section) {
            'tasks' => $user->tasks(),
            'planning' => $user->plans(),
            'projects' => $user->projects(),
            default => $user->lifeEntries()->where('module', $section),
        };

        return $query->whereNotNull('example_source_id')->delete();
    }

    private function insertSection(User $user, string $section): int
    {
        $isFirstRun = UserExampleState::insertOrIgnore(['user_id' => $user->id, 'module' => $section, 'created_at' => now()]) === 1;

        if (! $isFirstRun) {
            return 0;
        }

        $examples = $this->examples()->where('module', $section)->values();

        foreach ($examples->groupBy('entity') as $entity => $group) {
            match ($entity) {
                'task' => Task::insert($group->map(fn (array $example, int $index): array => $this->row($user, $example, [
                    'title' => $example['title'], 'category' => $example['category'], 'cadence' => $example['cadence'], 'priority' => $example['priority'], 'status' => 'pending', 'board_position' => $index,
                ]))->all()),
                'plan' => LifePlan::insert($group->map(fn (array $example): array => $this->row($user, $example, [
                    'title' => $example['title'], 'horizon' => $example['cadence'] === 'monthly' ? 'monthly' : 'weekly', 'status' => 'active', 'progress' => $example['progress'],
                ]))->all()),
                'project' => PersonalProject::insert($group->map(fn (array $example): array => $this->row($user, $example, [
                    'name' => $example['title'], 'description' => "{$example['category']} — {$example['description']}", 'status' => 'new', 'progress' => $example['progress'],
                ]))->all()),
                default => LifeEntry::insert($group->map(fn (array $example): array => $this->row($user, $example, [
                    'module' => $section, 'kind' => $example['category'], 'category' => $example['category'], 'cadence' => $example['cadence'], 'title' => $example['title'], 'status' => 'active', 'priority' => $example['priority'],
                    'progress' => $example['progress'], 'amount_cents' => $example['amountCents'] ?? null, 'tags' => json_encode(['مثال جاهز']), 'is_private' => true,
                ]))->all()),
            };
        }

        return $examples->count();
    }

    /**
     * @param  array<string, mixed>  $example
     * @param  array<string, mixed>  $columns
     * @return array<string, mixed>
     */
    private function row(User $user, array $example, array $columns): array
    {
        return ['user_id' => $user->id, 'description' => $example['description'], 'example_source_id' => $example['id'], 'created_at' => now(), 'updated_at' => now(), ...$columns];
    }

    /** @return Collection<int, array<string, mixed>> */
    private function examples(): Collection
    {
        return once(fn (): Collection => collect(File::json(resource_path('data/life-examples.json'))));
    }
}
