<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Task extends BaseModel
{
    protected $table = 'tasks';

    protected function casts(): array
    {
        return ['due_at' => 'datetime', 'completed' => 'boolean', 'board_position' => 'integer', 'project_id' => 'integer', 'recurring_parent_id' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function nextOccurrence(): HasOne
    {
        return $this->hasOne(self::class, 'recurring_parent_id');
    }
}
