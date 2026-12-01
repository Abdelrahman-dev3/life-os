<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class Workspace extends BaseModel
{
    protected $table = 'workspaces';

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
