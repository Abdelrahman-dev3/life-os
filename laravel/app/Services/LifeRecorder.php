<?php

namespace App\Services;

use App\Models\Goal;
use App\Models\LifeEntry;
use App\Models\LifePlan;
use App\Models\PersonalProject;
use App\Models\ProductEvent;
use App\Models\Task;
use App\Models\User;
use App\Models\UserNotification;
use App\Support\LifeOptions;
use Illuminate\Support\Facades\DB;

/**
 * Creation and completion rules shared by the API controllers and the assistant.
 */
class LifeRecorder
{
    /** @param array<string, mixed> $attributes */
    public function createTask(User $user, array $attributes): Task
    {
        return DB::transaction(function () use ($user, $attributes): Task {
            $attributes['completed'] = ($attributes['status'] ?? 'pending') === 'completed';
            $task = $user->tasks()->create($attributes);
            $this->log($user, 'tasks', "Added task: {$task->title}");
            $this->notify($user, 'task', 'مهمة جديدة', "أُضيفت المهمة «{$task->title}».", '/tasks');

            return $task;
        });
    }

    /** @param array<string, mixed> $attributes */
    public function updateTask(User $user, Task $task, array $attributes): void
    {
        DB::transaction(function () use ($user, $task, $attributes): void {
            $wasCompleted = $task->completed;

            if (isset($attributes['status'])) {
                $attributes['completed'] = $attributes['status'] === 'completed';
            }

            $task->update($attributes);

            if ($task->completed && ! $wasCompleted) {
                $this->log($user, 'tasks', "Completed task: {$task->title}");
                $this->notify($user, 'task', 'مهمة مكتملة', "أحسنت، أتممت «{$task->title}».", '/tasks');
            }
        });
    }

    /** @param array<string, mixed> $attributes */
    public function createGoal(User $user, array $attributes): Goal
    {
        $goal = $user->goals()->create($attributes);
        $this->log($user, 'planning', "Created goal: {$goal->title}");

        return $goal;
    }

    /** @param array<string, mixed> $attributes */
    public function createEntry(User $user, array $attributes): LifeEntry
    {
        return DB::transaction(function () use ($user, $attributes): LifeEntry {
            $entry = $user->lifeEntries()->create($attributes);
            $this->log($user, 'planning', "Added {$entry->module} record: {$entry->title}");
            $this->notify($user, 'module', 'سجل جديد', "أُضيف «{$entry->title}» إلى قسمك الشخصي.", LifeOptions::modulePath($entry->module));

            return $entry;
        });
    }

    /** @param array<string, mixed> $attributes */
    public function createPlan(User $user, array $attributes): LifePlan
    {
        $plan = $user->plans()->create($attributes);
        $this->notify($user, 'plan', 'خطة جديدة', "أُنشئت خطة «{$plan->title}».", '/plan');

        return $plan;
    }

    /** @param array<string, mixed> $attributes */
    public function createProject(User $user, array $attributes): PersonalProject
    {
        $project = $user->projects()->create($attributes);
        $this->notify($user, 'project', 'مشروع جديد', "أُنشئ مشروع «{$project->name}».", '/projects');

        return $project;
    }

    public function log(User $user, string $area, string $title): void
    {
        $user->activityLogs()->create(['area' => $area, 'title' => $title]);
    }

    public function notify(User $user, string $type, string $title, string $message, ?string $route = null): UserNotification
    {
        return $user->lifeNotifications()->create(['type' => $type, 'title' => $title, 'message' => $message, 'route' => $route]);
    }

    /**
     * Usage events are stored only for users who opted in.
     *
     * @param  array<string, mixed>|null  $metadata
     */
    public function track(User $user, string $eventType, ?array $metadata = null): bool
    {
        if (! $user->preferences()->analytics_consent) {
            return false;
        }

        ProductEvent::create(['user_id' => $user->id, 'event_type' => $eventType, 'metadata' => $metadata]);

        return true;
    }
}
