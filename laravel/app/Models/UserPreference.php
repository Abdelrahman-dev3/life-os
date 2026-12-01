<?php

namespace App\Models;

class UserPreference extends BaseModel
{
    protected $table = 'user_preferences';

    protected function casts(): array
    {
        return ['analytics_consent' => 'boolean', 'product_email_consent' => 'boolean', 'onboarding_completed_at' => 'datetime', 'weekly_review_dismissed_at' => 'datetime'];
    }
}
