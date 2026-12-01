<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PersonalProject extends BaseModel
{
    protected $table = 'personal_projects';

    protected function casts(): array
    {
        return ['planned_start_at' => 'datetime', 'planned_end_at' => 'datetime', 'progress' => 'integer', 'budget_cents' => 'integer'];
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(ProjectMilestone::class, 'project_id')->latest('updated_at');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class, 'project_id')->latest('updated_at');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
