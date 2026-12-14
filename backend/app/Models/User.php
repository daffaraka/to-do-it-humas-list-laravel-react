<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasUuids, Notifiable;

    protected $fillable = [
        'id',
        'name',
        'email',
        'email_verified_at',
        'password',
        'department_id',
        'role_id',
        'remember_token'
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function department()
    {
        return $this->belongsTo(Department::class);
    }

    public function viewDepartments()
    {
        return $this->belongsToMany(Department::class, 'user_department_views')
            ->withTimestamps();
    }
    public function role()
    {
        return $this->belongsTo(Role::class);
    }
    public function tasks()
    {
        return $this->hasMany(Task::class, 'pic_id');
    }
    public function collaboratedTasks()
    {
        return $this->belongsToMany(Task::class);
    }
    public function boards()
    {
        return $this->hasMany(Board::class);
    }
    public function kpis()
    {
        return $this->hasMany(Kpi::class);
    }
    public function comments()
    {
        return $this->hasMany(Comment::class);
    }
    public function notifications()
    {
        return $this->hasMany(Notification::class);
    }
}
