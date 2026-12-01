<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AssistantTest extends TestCase
{
    use RefreshDatabase;

    private const PLAN = ['action' => 'create_task', 'reply' => 'سأضيف المهمة.', 'title' => 'مشي', 'description' => '', 'category' => 'health', 'status' => 'pending', 'taskId' => 0, 'module' => 'none', 'horizon' => 'none', 'cadence' => 'daily'];

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
        config(['services.assistant.key' => 'test-key']);
        $this->actingAs($this->user = User::factory()->create());
    }

    private function fakeModel(mixed $content): void
    {
        Http::fake(['*/chat/completions' => Http::response(['choices' => [['message' => ['content' => $content]]]])]);
    }

    public function test_interpreting_a_command_changes_nothing_until_it_is_confirmed(): void
    {
        $this->fakeModel(json_encode(self::PLAN));

        $plan = $this->postJson('/api/v1/assistant/plan', ['command' => 'أضف مهمة مشي'])->assertOk()->json();
        $this->assertDatabaseCount('tasks', 0);

        $this->postJson('/api/v1/assistant/execute', $plan)->assertJsonPath('route', '/tasks');
        $this->assertDatabaseHas('tasks', ['user_id' => $this->user->id, 'title' => 'مشي', 'category' => 'health']);
    }

    public function test_an_invalid_model_answer_is_rejected(): void
    {
        $this->fakeModel(json_encode([...self::PLAN, 'action' => 'delete_everything']));

        $this->postJson('/api/v1/assistant/plan', ['command' => 'أمر'])->assertStatus(502);
    }

    public function test_it_reports_when_no_key_is_configured(): void
    {
        config(['services.assistant.key' => null]);

        $this->postJson('/api/v1/assistant/plan', ['command' => 'أمر'])->assertStatus(503);
    }

    public function test_it_cannot_change_another_users_task(): void
    {
        $task = Task::factory()->create();

        $this->postJson('/api/v1/assistant/execute', [...self::PLAN, 'action' => 'change_task_status', 'taskId' => $task->id, 'status' => 'completed'])->assertNotFound();
        $this->assertFalse($task->refresh()->completed);
    }

    public function test_creating_without_a_title_is_rejected(): void
    {
        $this->postJson('/api/v1/assistant/execute', [...self::PLAN, 'title' => ''])->assertUnprocessable();
    }
}
