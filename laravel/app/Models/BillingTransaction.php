<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BillingTransaction extends BaseModel
{
    protected $table = 'billing_transactions';

    protected function casts(): array
    {
        return ['amount_minor' => 'integer', 'period_months' => 'integer', 'gateway_response' => 'array', 'verified_at' => 'datetime'];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
