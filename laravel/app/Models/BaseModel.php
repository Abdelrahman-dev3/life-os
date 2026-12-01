<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Filled only from validated input or server-side values, never from a raw request.
 */
abstract class BaseModel extends Model
{
    use HasFactory;

    protected $guarded = ['id'];
}
