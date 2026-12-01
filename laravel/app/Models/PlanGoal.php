<?php

namespace App\Models;

class PlanGoal extends BaseModel
{
    protected $table = 'plan_goals';

    protected function casts(): array
    {
        return ['target_at' => 'datetime', 'progress' => 'integer'];
    }
}
