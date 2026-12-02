<?php

namespace App\Models;

class SubscriptionPlan extends BaseModel
{
    protected $table = 'subscription_plans';

    protected function casts(): array
    {
        return [
            'price_minor' => 'integer',
            'period_months' => 'integer',
            'max_members' => 'integer',
            'max_shared_records' => 'integer',
            'features' => 'array',
            'active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
