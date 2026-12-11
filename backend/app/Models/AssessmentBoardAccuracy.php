<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class AssessmentBoardAccuracy extends Model
{
    use HasUuids;

    protected $fillable = [
        'board_id',
        'stars',
        'updated_by',
    ];

    protected $casts = [
        'stars' => 'integer',
    ];
}
