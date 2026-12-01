<?php

namespace Database\Factories;

use App\Models\LifePlan;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LifePlan>
 */
class LifePlanFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'title' => fake()->sentence(3), 'horizon' => 'weekly'];
    }
}
