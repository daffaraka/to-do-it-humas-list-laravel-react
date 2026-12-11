<?php

namespace App\Providers;

use App\Models\AssessmentBoardAccuracy;
use App\Models\AssessmentNote;
use App\Models\AssessmentSetting;
use App\Models\AvicennaWaySheet;
use App\Models\Board;
use App\Models\Checklist;
use App\Models\Comment;
use App\Models\Department;
use App\Models\KategoriProgramKerja;
use App\Models\Kpi;
use App\Models\Label;
use App\Models\Meeting;
use App\Models\Notification;
use App\Models\Role;
use App\Models\Task;
use App\Models\TaskLabel;
use App\Models\TaskWeight;
use App\Models\User;
use App\Support\ResponseCache;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        RateLimiter::for('api', static function (Request $request): Limit {
            $key = $request->user()?->id ? 'user:' . $request->user()->id : 'ip:' . $request->ip();
            return Limit::perMinute(180)->by($key);
        });

        RateLimiter::for('auth', static fn (Request $request): Limit =>
            Limit::perMinute(15)->by('auth:' . $request->ip())
        );

        RateLimiter::for('ai', static function (Request $request): Limit {
            $key = $request->user()?->id ? 'ai:' . $request->user()->id : 'ai:' . $request->ip();
            return Limit::perMinute(20)->by($key);
        });

        $invalidate = static function (array $models, array $namespaces): void {
            foreach ($models as $model) {
                $model::saved(static fn () => ResponseCache::bump(...$namespaces));
                $model::deleted(static fn () => ResponseCache::bump(...$namespaces));
            }
        };

        $invalidate(
            [Task::class, Board::class, Kpi::class, Checklist::class, Comment::class, TaskLabel::class],
            [ResponseCache::NS_WORKSPACE]
        );

        $invalidate(
            [User::class, Role::class, Department::class, Label::class, KategoriProgramKerja::class, TaskWeight::class],
            [ResponseCache::NS_WORKSPACE, ResponseCache::NS_MASTER, ResponseCache::NS_AVICENNA]
        );

        $invalidate(
            [AvicennaWaySheet::class],
            [ResponseCache::NS_AVICENNA]
        );

        $invalidate(
            [Meeting::class, Notification::class, AssessmentSetting::class, AssessmentBoardAccuracy::class, AssessmentNote::class],
            [ResponseCache::NS_WORKSPACE]
        );
    }
}
