<?php

namespace App\Models;

class ProjectMilestone extends BaseModel
{
    protected $table = 'project_milestones';

    protected function casts(): array
    {
        return ['due_at' => 'datetime'];
    }
}
