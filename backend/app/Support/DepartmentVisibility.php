<?php

namespace App\Support;

use App\Models\Board;
use App\Models\Kpi;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class DepartmentVisibility
{
    /**
     * Return null for unrestricted users, otherwise the department IDs visible to the user.
     */
    public static function ids(User $user): ?array
    {
        $user->loadMissing(['role.viewDepartments', 'viewDepartments']);

        if (strtolower((string) $user->role?->name) === 'admin') {
            return null;
        }

        $ids = $user->role?->viewDepartments?->pluck('id')->all() ?? [];
        $ids = array_values(array_unique(array_merge(
            $ids,
            $user->viewDepartments?->pluck('id')->all() ?? [],
        )));
        if (!$ids && $user->department_id) {
            $ids = [$user->department_id];
        }

        return $ids;
    }

    public static function apply(Builder $query, User $user, string $column = 'department_id'): Builder
    {
        $ids = self::ids($user);
        return $ids === null ? $query : $query->whereIn($column, $ids);
    }

    /**
     * Scope department assessment data by the departments configured on the
     * user's role in Master Data -> Roles.
     *
     * This keeps the assessment shared for everyone viewing the same allowed
     * department while still respecting the role's department visibility.
     */
    public static function applyDepartmentAssessment(Builder $query, User $user, string $column = 'department_id'): Builder
    {
        return self::apply($query, $user, $column);
    }

    /**
     * Resolve board IDs accessible within the user's department scope (direct
     * board department or via parent WIG/KPI department) using flat indexed lookups.
     */
    public static function visibleBoardIds(User $user): ?array
    {
        $departmentIds = self::ids($user);
        if ($departmentIds === null) {
            return null;
        }

        $kpiIds = Kpi::query()->whereIn('department_id', $departmentIds)->pluck('id')->all();

        return Board::query()
            ->where(function (Builder $query) use ($departmentIds, $kpiIds) {
                $query->whereIn('department_id', $departmentIds);
                if ($kpiIds !== []) {
                    $query->orWhereIn('kpi_id', $kpiIds);
                }
            })
            ->pluck('id')
            ->all();
    }
}
