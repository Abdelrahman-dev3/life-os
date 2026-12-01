<?php

namespace App\Models;

class WorkspaceRecord extends BaseModel
{
    protected $table = 'workspace_records';

    protected function casts(): array
    {
        return ['due_at' => 'datetime'];
    }
}
