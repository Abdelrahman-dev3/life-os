<?php

namespace Database\Factories;

use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'title' => fake()->sentence(3), 'category' => 'focus', 'priority' => 'medium', 'status' => 'pending', 'cadence' => 'daily', 'completed' => false];
    }

    public function completed(): static
    {
        return $this->state(['status' => 'completed', 'completed' => true]);
    }
}
