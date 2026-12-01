<?php

namespace Database\Factories;

use App\Models\PersonalProject;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PersonalProject>
 */
class PersonalProjectFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'name' => fake()->sentence(3)];
    }
}
