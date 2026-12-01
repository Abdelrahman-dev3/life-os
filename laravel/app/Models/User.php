<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token', 'email_verified_at'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected function casts(): array
    {
        return ['email_verified_at' => 'datetime', 'last_signed_in_at' => 'datetime', 'password' => 'hashed'];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function preferences(): UserPreference
    {
        return UserPreference::firstOrCreate(['user_id' => $this->id])->refresh();
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function goals(): HasMany
    {
        return $this->hasMany(Goal::class);
    }

    public function plans(): HasMany
    {
        return $this->hasMany(LifePlan::class);
    }

    public function planGoals(): HasMany
    {
        return $this->hasMany(PlanGoal::class);
    }

    public function projects(): HasMany
    {
        return $this->hasMany(PersonalProject::class);
    }

    public function lifeEntries(): HasMany
    {
        return $this->hasMany(LifeEntry::class);
    }

    public function lifeMetrics(): HasMany
    {
        return $this->hasMany(LifeMetric::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(ActivityLog::class);
    }

    public function lifeNotifications(): HasMany
    {
        return $this->hasMany(UserNotification::class);
    }

    public function privacyRequests(): HasMany
    {
        return $this->hasMany(PrivacyRequest::class);
    }

    public function supportRequests(): HasMany
    {
        return $this->hasMany(SupportRequest::class);
    }
}
