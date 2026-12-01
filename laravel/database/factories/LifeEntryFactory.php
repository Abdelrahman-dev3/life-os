<?php

namespace Database\Factories;

use App\Models\LifeEntry;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LifeEntry>
 */
class LifeEntryFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'module' => 'health', 'title' => fake()->sentence(3), 'status' => 'active', 'progress' => 0];
    }
}
