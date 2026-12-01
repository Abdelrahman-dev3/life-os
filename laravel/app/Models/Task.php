<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Task extends BaseModel
{
    protected $table = 'tasks';

    protected function casts(): array
    {
        return ['due_at' => 'datetime', 'completed' => 'boolean', 'board_position' => 'integer', 'project_id' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
