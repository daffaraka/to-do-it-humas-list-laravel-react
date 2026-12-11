<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class AssessmentNote extends Model
{
    use HasUuids;

    protected $fillable = [
        'scope',
        'target_id',
        'note',
        'updated_by',
    ];
}
