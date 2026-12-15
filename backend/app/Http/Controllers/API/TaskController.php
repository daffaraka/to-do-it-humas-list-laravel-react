<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Board;
use App\Models\Department;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use App\Support\DepartmentVisibility;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;

class TaskController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if ($request->boolean('paginate')) {
            return response()->json($this->paginatedIndex($request, $user));
        }

        $isAssessmentMode = $request->input('mode') === 'assessment';

        $cacheSuffix = 'tasks:' . md5(json_encode([
            'start_date' => $request->input('start_date'),
            'end_date' => $request->input('end_date'),
            'boardId' => $request->input('boardId'),
            'department_scope' => $request->boolean('department_scope'),
            'compact' => $request->boolean('compact'),
            'mode' => $isAssessmentMode ? 'assessment' : 'full',
        ]));

        $payload = ResponseCache::rememberForVisibility(
            ResponseCache::NS_WORKSPACE,
            $user,
            $cacheSuffix,
            60,
            function () use ($request, $user, $isAssessmentMode): array {
                if ($request->has('start_date') && $request->has('end_date')) {
                    // Lightweight eager loading for Calendar — only columns needed by frontend
                    $query = Task::without(['taskWeight'])
                        ->with(['pic:id,name', 'labels:id,name,color', 'collaborators:id,name', 'board:id,kpi_id'])
                        ->select([
                            'id',
                            'title',
                            'pic_id',
                            'board_id',
                            'department_id',
                            'request_date',
                            'due_date',
                            'recurrence',
                            'column_id',
                            'priority',
                            'position',
                            'created_at',
                        ]);

                    $query->where(function ($q) use ($request) {
                        $q->whereBetween('due_date', [$request->start_date, $request->end_date])
                            ->orWhereBetween('request_date', [$request->start_date, $request->end_date])
                            ->orWhereNotNull('recurrence');
                    });
                } elseif ($isAssessmentMode) {
                    // Minimal payload for Assessment & Preview Raport (board metadata comes from /boards)
                    $query = Task::select([
                        'id',
                        'title',
                        'pic_id',
                        'board_id',
                        'request_date',
                        'due_date',
                        'end_date',
                        'recurrence',
                        'recurrence_statuses',
                        'column_id',
                        'priority',
                    ]);
                } elseif ($request->boolean('compact')) {
                    // Compact payload for View Jobs & Assessment screens (no descriptions, attachments, histories, comments)
                    $query = Task::with([
                        'pic:id,name,role_id,department_id',
                        'pic.role:id,name',
                        'pic.department:id,name',
                        'collaborators:id,name',
                        'board:id,title,kpi_id,department_id',
                        'checklists:id,task_id,completed',
                    ])->select([
                        'id',
                        'title',
                        'pic_id',
                        'board_id',
                        'department_id',
                        'request_date',
                        'due_date',
                        'end_date',
                        'recurrence',
                        'recurrence_statuses',
                        'column_id',
                        'priority',
                        'position',
                        'created_at',
                    ]);
                } else {
                    // Kanban board eager loading — comments & histories are lazy-loaded in CardModal
                    $query = Task::with(['pic:id,name,role_id,department_id', 'board:id,title,kpi_id,department_id', 'department:id,name', 'labels:id,name,color', 'checklists:id,task_id,text,completed', 'collaborators:id,name']);
                }

                if ($request->boardId) {
                    $query->where('board_id', $request->boardId);
                }

                $visibleDepartmentIds = DepartmentVisibility::ids($user);
                if ($request->boolean('department_scope')) {
                    if ($visibleDepartmentIds !== null) {
                        $visibleBoardIds = DepartmentVisibility::visibleBoardIds($user) ?? [];
                        $query->where(function ($taskQuery) use ($visibleDepartmentIds, $visibleBoardIds) {
                            $taskQuery->whereIn('department_id', $visibleDepartmentIds);
                            if ($visibleBoardIds !== []) {
                                $taskQuery->orWhereIn('board_id', $visibleBoardIds);
                            }
                        });
                    }
                } elseif ($visibleDepartmentIds !== null) {
                    $query->whereIn('department_id', $visibleDepartmentIds);
                }

                if ($isAssessmentMode) {
                    $tasks = $query->get();
                    $taskIds = $tasks->pluck('id')->all();
                    $collaboratorsByTask = $taskIds !== []
                        ? DB::table('task_user')
                            ->whereIn('task_id', $taskIds)
                            ->get(['task_id', 'user_id'])
                            ->groupBy('task_id')
                            ->map(fn (Collection $rows): array => $rows->pluck('user_id')->values()->all())
                            ->all()
                        : [];

                    return $this->serializeAssessmentTasks($tasks, $collaboratorsByTask);
                }

                $tasks = $query->orderBy('position')->get();

                if ($request->has('start_date') || $request->boolean('compact')) {
                    $tasks->each(fn ($t) => $t->board?->makeHidden(['tasks']));
                }

                return $tasks->toArray();
            }
        );

        return response()->json($payload);
    }

    /**
     * Format tasks for assessment mode without redundant relations, unused fields, or null values.
     *
     * @param  Collection<int, Task>  $tasks
     * @param  array<string, list<string>>  $collaboratorsByTask
     * @return list<array<string, mixed>>
     */
    private function serializeAssessmentTasks(Collection $tasks, array $collaboratorsByTask): array
    {
        return $tasks->map(function (Task $task) use ($collaboratorsByTask): array {
            $task->setAppends(['recurrence_count']);
            $task->makeHidden(['request_date', 'recurrence']);

            $item = array_filter(
                $task->toArray(),
                static fn (mixed $value): bool => $value !== null,
            );

            $collaboratorIds = $collaboratorsByTask[$task->id] ?? [];
            if ($collaboratorIds !== []) {
                $item['collaborator_ids'] = $collaboratorIds;
            }

            return $item;
        })->values()->all();
    }

    private function paginatedIndex(Request $request, User $user): array
    {
        $page = max(1, (int) $request->input('page', 1));
        $perPage = min(max((int) $request->input('per_page', 10), 1), 100);
        $search = trim((string) $request->input('search', ''));
        $picId = trim((string) $request->input('pic_id', ''));
        $departmentId = trim((string) $request->input('department_id', ''));
        $dateFrom = trim((string) $request->input('date_from', ''));
        $dateTo = trim((string) $request->input('date_to', ''));
        $sortBy = (string) $request->input('sort_by', '');
        $sortDir = strtolower((string) $request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $ownedOnly = $request->boolean('owned_only');
        $isAdmin = strtolower((string) $user->role?->name) === 'admin';

        $cacheSuffix = 'tasks:paginated:' . md5(json_encode([
            'page' => $page,
            'per_page' => $perPage,
            'search' => $search,
            'pic_id' => $picId,
            'department_id' => $departmentId,
            'date_from' => $dateFrom,
            'date_to' => $dateTo,
            'sort_by' => $sortBy,
            'sort_dir' => $sortDir,
            'owned_only' => $ownedOnly,
        ]));

        $resolver = function () use ($user, $page, $perPage, $search, $picId, $departmentId, $dateFrom, $dateTo, $sortBy, $sortDir, $ownedOnly, $isAdmin): array {
            $query = Task::with([
                'pic:id,name',
                'board:id,title',
                'department:id,name',
            ])->select([
                'id',
                'title',
                'pic_id',
                'board_id',
                'department_id',
                'request_date',
                'due_date',
                'end_date',
                'recurrence',
                'column_id',
                'priority',
                'position',
                'created_at',
            ]);

            if ($ownedOnly && !$isAdmin) {
                $query->where(function ($ownerQuery) use ($user) {
                    $ownerQuery->where('pic_id', $user->id)
                        ->orWhereHas('collaborators', fn ($collab) => $collab->where('users.id', $user->id));
                });
            } else {
                $visibleDepartmentIds = DepartmentVisibility::ids($user);
                if ($visibleDepartmentIds !== null) {
                    $query->whereIn('department_id', $visibleDepartmentIds);
                }
            }

            if ($picId !== '') {
                $query->where('pic_id', $picId);
            }
            if ($departmentId !== '') {
                $query->where('department_id', $departmentId);
            }
            if ($dateFrom !== '') {
                $query->whereRaw('COALESCE(due_date, DATE(end_date), request_date, DATE(created_at)) >= ?', [$dateFrom]);
            }
            if ($dateTo !== '') {
                $query->whereRaw('COALESCE(request_date, due_date, DATE(created_at)) <= ?', [$dateTo]);
            }
            if ($search !== '') {
                $like = '%' . $search . '%';
                $query->where(function ($subQuery) use ($like) {
                    $subQuery->where('title', 'like', $like)
                        ->orWhereHas('pic', fn ($q) => $q->where('name', 'like', $like))
                        ->orWhereHas('board', fn ($q) => $q->where('title', 'like', $like))
                        ->orWhereHas('department', fn ($q) => $q->where('name', 'like', $like));
                });
            }

            $this->applyTaskSort($query, $sortBy, $sortDir);

            $paginator = $query->paginate($perPage, ['*'], 'page', $page);
            return $paginator->toArray();
        };

        return ($ownedOnly && !$isAdmin)
            ? ResponseCache::rememberForUser(ResponseCache::NS_WORKSPACE, $user, $cacheSuffix, 60, $resolver)
            : ResponseCache::rememberForVisibility(ResponseCache::NS_WORKSPACE, $user, $cacheSuffix, 60, $resolver);
    }

    private function applyTaskSort($query, string $sortBy, string $sortDir): void
    {
        $directMap = [
            'title' => 'title',
            'columnId' => 'column_id',
            'priority' => 'priority',
            'requestDate' => 'request_date',
            'dueDate' => 'due_date',
            'createdAt' => 'created_at',
        ];

        if (isset($directMap[$sortBy])) {
            $query->orderBy($directMap[$sortBy], $sortDir);
            return;
        }
        if ($sortBy === 'pic') {
            $query->orderBy(User::select('name')->whereColumn('users.id', 'tasks.pic_id')->limit(1), $sortDir);
            return;
        }
        if ($sortBy === 'board') {
            $query->orderBy(Board::select('title')->whereColumn('boards.id', 'tasks.board_id')->limit(1), $sortDir);
            return;
        }
        if ($sortBy === 'department') {
            $query->orderBy(Department::select('name')->whereColumn('departments.id', 'tasks.department_id')->limit(1), $sortDir);
            return;
        }

        $query->orderByDesc('created_at')->orderBy('position');
    }

    public function show($id)
    {
        $user = request()->user();
        $taskQuery = Task::with(['pic', 'board', 'department', 'labels', 'checklists', 'comments.user', 'collaborators', 'histories.user']);
        $visibleDepartmentIds = DepartmentVisibility::ids($user);
        if ($visibleDepartmentIds !== null) {
            $taskQuery->where(function ($query) use ($visibleDepartmentIds, $user) {
                $query->whereIn('department_id', $visibleDepartmentIds)
                    ->orWhere('pic_id', $user->id)
                    ->orWhereHas('collaborators', fn ($collab) => $collab->where('users.id', $user->id));
            });
        }
        $task = $taskQuery->findOrFail($id);

        return response()->json($task);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => 'required|string|max:5000',
            'description' => 'required|string|max:100000',
            'boardId' => 'required',
            'departmentId' => 'nullable',
            'picId' => 'nullable',
            'priority' => 'nullable',
            'requestDate' => 'nullable',
            'dueDate' => 'nullable',
            'recurrence' => 'nullable|in:daily,weekly,monthly',
            'attachment' => 'nullable|file|mimes:jpg,jpeg,png,doc,docx,xls,xlsx,ppt,pptx,pdf|max:10240',
            'collaborator_ids' => 'nullable|array',
            'collaborator_ids.*' => 'exists:users,id',
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $attachmentPath = null;
        if ($request->hasFile('attachment')) {
            $attachmentPath = $request->file('attachment')->store('attachments', 'public');
        }

        $task = DB::transaction(function () use ($data, $request, $attachmentPath) {
            $maxPosition = Task::where('board_id', $data['boardId'])->lockForUpdate()->max('position');

            $task = Task::create([
                'title' => $data['title'],
                'description' => $data['description'],
                'board_id' => $data['boardId'],
                'department_id' => $request->user()->department_id,
                'pic_id' => $data['picId'] ?? $request->user()->id,
                'priority' => blank($data['priority'] ?? null) ? 'low' : $data['priority'],
                'request_date' => $data['requestDate'] ?? null,
                'due_date' => $data['dueDate'] ?? null,
                'recurrence' => $data['recurrence'] ?? null,
                'position' => $maxPosition + 1,
                'attachment' => $attachmentPath,
                'new_date' => now(),
                'column_id' => 'new',
            ]);

            if (isset($data['collaborator_ids']) && is_array($data['collaborator_ids'])) {
                $task->collaborators()->sync($data['collaborator_ids']);
            }

            if ($request->has('label_ids') && is_array($request->input('label_ids'))) {
                $currentLabels = $task->labels()->pluck('labels.id')->toArray();
                $newLabels = $request->input('label_ids');

                $toAttach = array_diff($newLabels, $currentLabels);
                $toDetach = array_diff($currentLabels, $newLabels);

                if (!empty($toDetach)) {
                    $task->labels()->detach($toDetach);
                }
                if (!empty($toAttach)) {
                    $attachData = [];
                    foreach ($toAttach as $labelId) {
                        $attachData[$labelId] = ['id' => (string) \Illuminate\Support\Str::uuid()];
                    }
                    $task->labels()->attach($attachData);
                }
            }

            $task->histories()->create([
                'user_id' => $request->user()->id,
                'action' => 'new'
            ]);

            return $task;
        });

        ResponseCache::bump(ResponseCache::NS_WORKSPACE);

        return response()->json($task->load(['pic', 'collaborators', 'labels', 'checklists']), 201);
    }

    public function reorder(Request $request)
    {
        $validated = $request->validate([
            'column_id' => 'required|in:new,progress,done',
            'items' => 'required|array|min:1',
            'items.*.id' => 'required|uuid|exists:tasks,id',
            'items.*.position' => 'required|integer|min:0',
        ]);

        DB::transaction(function () use ($validated, $request): void {
            $columnId = $validated['column_id'];
            $itemIds = array_column($validated['items'], 'id');
            $tasks = Task::whereIn('id', $itemIds)->get()->keyBy('id');

            foreach ($validated['items'] as $item) {
                $task = $tasks->get($item['id']);
                if (!$task) {
                    continue;
                }

                $updateData = [
                    'position' => $item['position'],
                    'column_id' => $columnId,
                ];

                $columnChanged = $task->column_id !== $columnId;
                $isCompleted = false;
                if ($columnChanged) {
                    if ($columnId === 'new') {
                        $updateData['new_date'] = now();
                    } elseif ($columnId === 'progress') {
                        $updateData['proses_date'] = now();
                    } elseif ($columnId === 'done') {
                        $updateData['end_date'] = now();
                        $isCompleted = true;
                    }
                }

                $task->update($updateData);

                if ($columnChanged) {
                    $task->histories()->create([
                        'user_id' => $request->user()->id,
                        'action' => $isCompleted ? 'selesai' : 'update',
                    ]);
                }
            }
        });

        ResponseCache::bump(ResponseCache::NS_WORKSPACE);

        return response()->json(['status' => 'success']);
    }

    public function update(Request $request, $id)
    {
        $task = Task::findOrFail($id);

        $request->validate([
            'title' => 'sometimes|required|string|max:5000',
            'description' => 'sometimes|required|string|max:100000',
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $data = $request->all();
        $updateData = [];
        if (isset($data['title'])) $updateData['title'] = $data['title'];
        if (isset($data['description'])) $updateData['description'] = $data['description'];

        $boardId = $data['board_id'] ?? $data['boardId'] ?? null;
        if ($boardId) $updateData['board_id'] = $boardId;

        if (isset($data['position'])) $updateData['position'] = $data['position'];

        if (array_key_exists('request_date', $data)) $updateData['request_date'] = $data['request_date'];
        if (array_key_exists('requestDate', $data)) $updateData['request_date'] = $data['requestDate'];

        if (array_key_exists('due_date', $data)) $updateData['due_date'] = $data['due_date'];
        if (array_key_exists('dueDate', $data)) $updateData['due_date'] = $data['dueDate'];
        if (array_key_exists('recurrence', $data)) {
            $request->validate(['recurrence' => 'nullable|in:daily,weekly,monthly']);
            $updateData['recurrence'] = $data['recurrence'];
        }
        if (array_key_exists('recurrence_statuses', $data) || array_key_exists('recurrenceStatuses', $data)) {
            $statuses = $data['recurrence_statuses'] ?? $data['recurrenceStatuses'];
            $request->merge(['recurrence_statuses' => $statuses]);
            $request->validate(['recurrence_statuses' => 'nullable|array']);
            foreach ($statuses ?? [] as $occurrenceStatus) {
                $status = is_array($occurrenceStatus)
                    ? ($occurrenceStatus['status'] ?? null)
                    : $occurrenceStatus;
                if (!in_array($status, ['new', 'progress', 'done'], true)) {
                    abort(422, 'Status recurrence tidak valid.');
                }
            }
            $updateData['recurrence_statuses'] = $statuses;
        }

        if (array_key_exists('priority', $data)) {
            $updateData['priority'] = blank($data['priority']) ? 'low' : $data['priority'];
        } elseif (blank($task->priority)) {
            $updateData['priority'] = 'low';
        }

        if (array_key_exists('document_link', $data)) $updateData['document_link'] = $data['document_link'];
        if (array_key_exists('documentLink', $data)) $updateData['document_link'] = $data['documentLink'];

        if ($request->hasFile('attachment')) {
            $updateData['attachment'] = $request->file('attachment')->store('attachments', 'public');
        }

        $columnId = $data['column_id'] ?? $data['columnId'] ?? null;
        $isCompleted = false;
        if ($columnId && $columnId !== $task->column_id) {
            $updateData['column_id'] = $columnId;
            if ($columnId === 'new') {
                $updateData['new_date'] = now();
            } elseif ($columnId === 'progress') {
                $updateData['proses_date'] = now();
            } elseif ($columnId === 'done') {
                $updateData['end_date'] = now();
                $isCompleted = true;
            }
        }

        if (isset($data['collaborator_ids']) && is_array($data['collaborator_ids'])) {
            $task->collaborators()->sync($data['collaborator_ids']);
        }

        if ($request->has('label_ids') && is_array($request->input('label_ids'))) {
            $currentLabels = $task->labels()->pluck('labels.id')->toArray();
            $newLabels = $request->input('label_ids');

            $toAttach = array_diff($newLabels, $currentLabels);
            $toDetach = array_diff($currentLabels, $newLabels);

            if (!empty($toDetach)) {
                $task->labels()->detach($toDetach);
            }
            if (!empty($toAttach)) {
                $attachData = [];
                foreach ($toAttach as $labelId) {
                    $attachData[$labelId] = ['id' => (string) \Illuminate\Support\Str::uuid()];
                }
                $task->labels()->attach($attachData);
            }
        }

        $task->update($updateData);

        $task->histories()->create([
            'user_id' => $request->user()->id,
            'action' => $isCompleted ? 'selesai' : 'update'
        ]);

        ResponseCache::bump(ResponseCache::NS_WORKSPACE);

        return response()->json(['id' => $task->id, 'status' => 'success']);
    }

    public function destroy($id)
    {
        Task::destroy($id);
        ResponseCache::bump(ResponseCache::NS_WORKSPACE);
        return response()->json(['message' => 'Task deleted']);
    }

    public function myJobs(Request $request)
    {
        $user = $request->user();
        $payload = ResponseCache::rememberForUser(
            ResponseCache::NS_WORKSPACE,
            $user,
            'my-jobs:' . ResponseCache::visibilityScopeHash($user),
            60,
            function () use ($user): array {
                $tasksQuery = Task::with(['board:id,title,kpi_id,department_id'])
                    ->select(['id', 'title', 'pic_id', 'board_id', 'column_id', 'priority', 'due_date', 'request_date', 'created_at'])
                    ->where('pic_id', $user->id)
                    ->where('column_id', '!=', 'done');

                return DepartmentVisibility::apply($tasksQuery, $user)->get()->toArray();
            }
        );

        return response()->json($payload);
    }
}
