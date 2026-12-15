<?php
namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use App\Support\DepartmentVisibility;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;

class UserController extends Controller
{
    public function index(Request $request) {
        $departmentScope = $request->boolean('department_scope') ? '1' : '0';
        $mode = $request->input('mode') === 'assessment' ? 'assessment' : 'full';
        $user = $request->user();
        $namespace = ($mode === 'assessment' && $request->boolean('department_scope'))
            ? ResponseCache::NS_WORKSPACE
            : ResponseCache::NS_MASTER;

        $users = ResponseCache::rememberForVisibility(
            $namespace,
            $user,
            "users:{$departmentScope}:{$mode}",
            60,
            function () use ($request, $user, $mode): array {
                $query = $mode === 'assessment'
                    ? User::with(['role:id,name', 'department:id,name', 'viewDepartments:id,name'])
                        ->select(['id', 'name', 'email', 'role_id', 'department_id'])
                    : User::with(['role.viewDepartments:id,name', 'viewDepartments:id,name', 'department']);

                if ($request->boolean('department_scope')) {
                    if ($mode === 'assessment') {
                        $visibleDepartmentIds = DepartmentVisibility::ids($user);
                        if ($visibleDepartmentIds !== null) {
                            $visibleBoardIds = DepartmentVisibility::visibleBoardIds($user) ?? [];
                            $collaboratorIds = DB::table('task_user')
                                ->join('tasks', 'tasks.id', '=', 'task_user.task_id')
                                ->where(function ($taskQuery) use ($visibleDepartmentIds, $visibleBoardIds) {
                                    $taskQuery->whereIn('tasks.department_id', $visibleDepartmentIds);
                                    if ($visibleBoardIds !== []) {
                                        $taskQuery->orWhereIn('tasks.board_id', $visibleBoardIds);
                                    }
                                })
                                ->distinct()
                                ->pluck('task_user.user_id')
                                ->all();

                            $query->where(function ($userQuery) use ($visibleDepartmentIds, $collaboratorIds) {
                                $userQuery->whereIn('department_id', $visibleDepartmentIds);
                                if ($collaboratorIds !== []) {
                                    $userQuery->orWhereIn('id', $collaboratorIds);
                                }
                            });
                        }
                    } else {
                        $query = DepartmentVisibility::applyDepartmentAssessment($query, $user);
                    }
                } else {
                    $query = DepartmentVisibility::apply($query, $user);
                }

                return $query->get()->toArray();
            },
        );

        return response()->json($users);
    }

    public function collaborators() {
        $users = ResponseCache::rememberGlobal(
            ResponseCache::NS_MASTER,
            'users:collaborators',
            120,
            fn () => User::with(['role', 'department'])->get()->toArray(),
        );

        return response()->json($users);
    }

    public function store(Request $request) {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:6',
            'department_id' => 'required|exists:departments,id',
            'role_id' => 'required|exists:roles,id',
            'department_ids' => 'sometimes|array',
            'department_ids.*' => 'uuid|exists:departments,id',
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $data['password'] = Hash::make($data['password']);
        $user = User::create($data);
        $user->viewDepartments()->sync(array_values(array_unique(array_merge(
            $data['department_ids'] ?? [],
            [$data['department_id']],
        ))));
        ResponseCache::bump(ResponseCache::NS_WORKSPACE, ResponseCache::NS_AVICENNA, ResponseCache::NS_MASTER);

        return response()->json($user->load(['role', 'department', 'viewDepartments']), 201);
    }

    public function show($id) {
        return response()->json(User::with(['role', 'department'])->findOrFail($id));
    }

    public function update(Request $request, $id) {
        $user = User::findOrFail($id);

        $rules = [
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|max:255|unique:users,email,' . $id,
            'department_id' => 'sometimes|required|exists:departments,id',
            'role_id' => 'sometimes|required|exists:roles,id',
            'department_ids' => 'sometimes|array',
            'department_ids.*' => 'uuid|exists:departments,id',
        ];

        if ($request->filled('password')) {
            $rules['password'] = 'string|min:6';
        }

        $data = $request->validate(
            $rules,
            IndonesianValidationMessages::messages(),
            IndonesianValidationMessages::attributes(),
        );
        
        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }
        
        $user->update($data);
        if (array_key_exists('department_ids', $data)) {
            $user->viewDepartments()->sync(array_values(array_unique(array_merge(
                $data['department_ids'],
                [$user->department_id],
            ))));
        }
        ResponseCache::bump(ResponseCache::NS_WORKSPACE, ResponseCache::NS_AVICENNA, ResponseCache::NS_MASTER);
        return response()->json($user->load(['role', 'department', 'viewDepartments']));
    }

    public function destroy($id) {
        try {
            User::destroy($id);
            return response()->json(['message' => 'Deleted']);
        } catch (\Illuminate\Database\QueryException $e) {
            if ($e->getCode() === '23000') {
                return response()->json(['message' => 'Gagal menghapus: Pengguna ini masih terkait dengan data lain (Task, Project, dll).'], 400);
            }
            return response()->json(['message' => 'Gagal menghapus data pengguna.'], 500);
        }
    }
}
