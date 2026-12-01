<?php

namespace App\Models;

class ProductEvent extends BaseModel
{
    protected $table = 'product_events';

    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['metadata' => 'array'];
    }
}
