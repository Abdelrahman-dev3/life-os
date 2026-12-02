<?php

namespace Tests\Feature;

use App\Models\LifeEntry;
use App\Models\LifePlan;
use App\Models\PersonalProject;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class PersonalDataTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs($this->user = User::factory()->create());
    }

    public function test_task_creation_normalizes_the_title_and_notifies_the_user(): void
    {
        $this->postJson('/api/v1/tasks', ['title' => '  قراءة   كتاب ', 'category' => 'learning', 'dueAt' => '2026-12-05T10:00:00+03:00'])->assertCreated();

        $this->assertDatabaseHas('tasks', ['user_id' => $this->user->id, 'title' => 'قراءة كتاب', 'due_at' => '2026-12-05 07:00:00']);
        $this->getJson('/api/v1/notifications')->assertJsonPath('0.route', '/tasks');
        $this->getJson('/api/v1/tasks')->assertJsonPath('0.boardPosition', 0)->assertJsonPath('0.completed', false);
    }

    public function test_completing_a_task_notifies_only_on_the_transition(): void
    {
        $task = Task::factory()->for($this->user)->create();

        $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'completed'])->assertNoContent();
        $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'completed'])->assertNoContent();

        $this->assertTrue($task->refresh()->completed);
        $this->assertSame(1, $this->user->lifeNotifications()->count());

        $this->patchJson("/api/v1/tasks/{$task->id}", ['status' => 'review'])->assertNoContent();
        $this->assertFalse($task->refresh()->completed);
    }

    public function test_due_completed_recurring_task_creates_only_one_new_occurrence(): void
    {
        Carbon::setTestNow('2026-12-02 12:00:00');
        $task = Task::factory()->for($this->user)->completed()->create(['cadence' => 'daily', 'updated_at' => '2026-12-01 08:00:00']);

        $this->getJson('/api/v1/tasks')->assertOk()->assertJsonCount(2);
        $this->getJson('/api/v1/tasks')->assertOk()->assertJsonCount(2);

        $this->assertDatabaseCount('tasks', 2);
        $this->assertDatabaseHas('tasks', ['user_id' => $this->user->id, 'recurring_parent_id' => $task->id, 'status' => 'pending', 'completed' => false]);
        Carbon::setTestNow();
    }

    public function test_completed_recurring_task_waits_until_the_next_cadence(): void
    {
        Carbon::setTestNow('2026-12-02 12:00:00');
        Task::factory()->for($this->user)->completed()->create(['cadence' => 'weekly', 'updated_at' => '2026-12-02 08:00:00']);

        $this->getJson('/api/v1/tasks')->assertOk()->assertJsonCount(1);

        Carbon::setTestNow();
    }

    public function test_a_task_cannot_be_attached_to_another_users_project(): void
    {
        $project = PersonalProject::factory()->create();

        $this->postJson('/api/v1/tasks', ['title' => 'مهمة', 'projectId' => $project->id])->assertJsonValidationErrors('projectId');
    }

    public function test_tags_survive_editing_a_record(): void
    {
        $this->postJson('/api/v1/life', ['module' => 'finance', 'title' => 'راتب', 'tags' => ['عمل', 'شهري'], 'amountCents' => 200000])->assertCreated();
        $entry = LifeEntry::sole();

        $this->patchJson("/api/v1/life/{$entry->id}", ['progress' => 40, 'amountCents' => null])->assertNoContent();

        $this->getJson('/api/v1/life?module=finance')
            ->assertJsonPath('0.tags', ['عمل', 'شهري'])->assertJsonPath('0.progress', 40)->assertJsonPath('0.amountCents', null);
    }

    public function test_out_of_range_values_are_rejected(): void
    {
        $this->postJson('/api/v1/life', ['module' => 'unknown', 'title' => '   ', 'progress' => 101, 'tags' => array_fill(0, 13, 'x')])
            ->assertJsonValidationErrors(['module', 'title', 'progress', 'tags']);
    }

    public function test_plans_and_projects_return_their_children(): void
    {
        $plan = LifePlan::factory()->for($this->user)->create();
        $project = PersonalProject::factory()->for($this->user)->create();

        $this->postJson("/api/v1/plans/{$plan->id}/goals", ['title' => 'هدف'])->assertCreated();
        $this->postJson("/api/v1/projects/{$project->id}/milestones", ['title' => 'معلم'])->assertCreated();

        $this->getJson('/api/v1/plans')->assertJsonPath('0.goals.0.title', 'هدف');
        $this->getJson('/api/v1/projects')->assertJsonPath('0.milestones.0.title', 'معلم')->assertJsonPath('0.tasks', []);
    }

    public function test_one_user_cannot_touch_another_users_records(): void
    {
        $task = Task::factory()->create();
        $entry = LifeEntry::factory()->create();
        $plan = LifePlan::factory()->create();
        $project = PersonalProject::factory()->create();

        foreach (["tasks/{$task->id}", "life/{$entry->id}", "plans/{$plan->id}", "projects/{$project->id}"] as $path) {
            $this->patchJson("/api/v1/{$path}", ['progress' => 10, 'status' => 'completed', 'priority' => 'low'])->assertStatus(str_starts_with($path, 'projects') ? 422 : 404);
            $this->deleteJson("/api/v1/{$path}")->assertNotFound();
        }

        $this->patchJson("/api/v1/projects/{$project->id}", ['progress' => 10])->assertNotFound();
        $this->postJson("/api/v1/plans/{$plan->id}/goals", ['title' => 'x'])->assertNotFound();
        $this->postJson("/api/v1/projects/{$project->id}/milestones", ['title' => 'x'])->assertNotFound();
        $this->getJson('/api/v1/tasks')->assertExactJson([]);
        $this->getJson('/api/v1/privacy/export')->assertJsonPath('tasks', [])->assertJsonPath('lifeEntries', []);
    }

    public function test_analytics_aggregates_and_filters_the_users_data(): void
    {
        LifeEntry::factory()->for($this->user)->create(['module' => 'health', 'progress' => 20]);
        LifeEntry::factory()->for($this->user)->create(['module' => 'health', 'progress' => 60, 'status' => 'completed']);
        LifeEntry::factory()->for($this->user)->create(['module' => 'finance', 'progress' => 90]);
        LifeEntry::factory()->create(['module' => 'health', 'progress' => 100]);
        Task::factory()->for($this->user)->completed()->create();
        Task::factory()->for($this->user)->create();

        $this->getJson('/api/v1/analytics?modules[]=health')
            ->assertJsonCount(1, 'modules')->assertJsonPath('modules.0.progress', 40)->assertJsonPath('modules.0.completed', 1);
        $this->getJson('/api/v1/analytics?sort=progress_desc&taskStatuses[]=completed')
            ->assertJsonPath('modules.0.module', 'finance')->assertJsonPath('taskMetrics.total', 1);
        $this->getJson('/api/v1/life/summary')->assertJsonPath('health', ['count' => 2, 'completed' => 1, 'totalProgress' => 80]);
        $this->getJson('/api/v1/dashboard')->assertJsonCount(2, 'tasks');
    }

    public function test_examples_are_added_once_and_cleared_without_touching_own_records(): void
    {
        $own = Task::factory()->for($this->user)->create();

        $this->getJson('/api/v1/examples')->assertJsonPath('initialized', false);
        $this->postJson('/api/v1/examples')->assertJsonPath('created', 138);
        $this->postJson('/api/v1/examples')->assertJsonPath('created', 0);
        $this->deleteJson('/api/v1/examples/tasks')->assertJsonPath('deleted', 3);

        $this->assertModelExists($own);
        $this->assertSame(1, $this->user->tasks()->count());
        $this->deleteJson('/api/v1/examples/nope')->assertNotFound();
    }

    public function test_usage_events_require_consent(): void
    {
        $this->postJson('/api/v1/product-events', ['eventType' => 'onboarding_completed'])->assertJsonPath('tracked', false);
        $this->patchJson('/api/v1/preferences', ['analyticsConsent' => true])->assertJsonPath('analyticsConsent', true);
        $this->postJson('/api/v1/product-events', ['eventType' => 'onboarding_completed'])->assertJsonPath('tracked', true);

        $this->patchJson('/api/v1/preferences', ['analyticsConsent' => false])->assertJsonPath('analyticsConsent', false);
    }

    public function test_repeating_a_privacy_request_reuses_the_pending_one(): void
    {
        $this->postJson('/api/v1/privacy/requests', ['type' => 'deletion'])->assertJsonPath('reused', false);
        $this->postJson('/api/v1/privacy/requests', ['type' => 'deletion'])->assertJsonPath('reused', true);
    }

    public function test_goals_and_metrics_are_recorded(): void
    {
        $id = $this->postJson('/api/v1/goals', ['title' => 'هدف', 'area' => 'health'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/goals/{$id}", ['progress' => 55])->assertNoContent();
        $this->putJson('/api/v1/metrics/health', ['progress' => 70])->assertNoContent();

        $this->getJson('/api/v1/dashboard')->assertJsonPath('goals.0.progress', 55)->assertJsonPath('metrics.0.progress', 70);
        $this->putJson('/api/v1/metrics/unknown', ['progress' => 70])->assertNotFound();
    }
}
