<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LifeEntry extends BaseModel
{
    protected $table = 'life_entries';

    protected function casts(): array
    {
        return ['tags' => 'array', 'is_private' => 'boolean', 'occurred_at' => 'datetime', 'progress' => 'integer', 'amount_cents' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
