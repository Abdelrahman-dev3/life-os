<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Workspace>
 */
class WorkspaceFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['owner_id' => User::factory(), 'name' => fake()->company(), 'plan' => 'team'];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Workspace $workspace): void {
            $workspace->members()->create(['user_id' => $workspace->owner_id, 'role' => 'owner']);
        });
    }

    public function free(): static
    {
        return $this->state(['plan' => 'free']);
    }
}
