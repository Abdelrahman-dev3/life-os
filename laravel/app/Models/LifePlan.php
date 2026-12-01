<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LifePlan extends BaseModel
{
    protected $table = 'life_plans';

    protected function casts(): array
    {
        return ['start_at' => 'datetime', 'target_at' => 'datetime', 'progress' => 'integer'];
    }

    public function goals(): HasMany
    {
        return $this->hasMany(PlanGoal::class, 'plan_id')->latest('updated_at');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
