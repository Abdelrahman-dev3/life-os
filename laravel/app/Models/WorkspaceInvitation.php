<?php

namespace App\Models;

class WorkspaceInvitation extends BaseModel
{
    protected $table = 'workspace_invitations';

    protected function casts(): array
    {
        return ['expires_at' => 'datetime'];
    }
}
