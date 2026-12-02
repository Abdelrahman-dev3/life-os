<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class Workspace extends BaseModel
{
    protected $table = 'workspaces';

    protected function casts(): array
    {
        return ['plan_expires_at' => 'datetime'];
    }

    public function members(): HasMany
    {
        return $this->hasMany(WorkspaceMember::class);
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(WorkspaceInvitation::class);
    }

    public function records(): HasMany
    {
        return $this->hasMany(WorkspaceRecord::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(WorkspaceRecordActivity::class);
    }
}
