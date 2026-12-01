<?php

namespace App\Models;

class PrivacyRequest extends BaseModel
{
    protected $table = 'privacy_requests';

    public $timestamps = false;

    protected function casts(): array
    {
        return ['requested_at' => 'datetime', 'processed_at' => 'datetime'];
    }
}
