<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportRequest extends BaseModel
{
    protected $table = 'support_requests';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
