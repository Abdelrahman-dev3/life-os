<?php

namespace App\Models;

class Goal extends BaseModel
{
    protected $table = 'goals';

    protected function casts(): array
    {
        return ['target_date' => 'datetime', 'progress' => 'integer'];
    }
}
