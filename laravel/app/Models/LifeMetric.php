<?php

namespace App\Models;

class LifeMetric extends BaseModel
{
    protected $table = 'life_metrics';

    protected function casts(): array
    {
        return ['progress' => 'integer'];
    }
}
