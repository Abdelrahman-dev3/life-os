<?php

namespace App\Models;

class UserNotification extends BaseModel
{
    protected $table = 'user_notifications';

    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['metadata' => 'array', 'read_at' => 'datetime'];
    }
}
