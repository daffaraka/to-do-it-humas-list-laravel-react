<?php

namespace App\Services;

use App\Http\Controllers\API\AvicennaWayController;
use App\Models\AssessmentBoardAccuracy;
use App\Models\AssessmentNote;
use App\Models\AssessmentSetting;
use App\Models\Board;
use App\Models\Kpi;
use App\Models\Task;
use App\Models\User;
use App\Support\DepartmentVisibility;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AssessmentService
{
    private const ID_MONTHS = [
        1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr',
        5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu',
        9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
    ];

    public function __construct(
        private readonly AvicennaWayController $avicennaWayController,
    ) {}

    public function canEdit(User $user): bool
    {
        return strtolower((string) $user->role?->name) === 'admin';
    }

    /**
     * @return array{wig: int, program: int, punctuality: int, accuracy: int, avicenna: int}
     */
    public function getWeights(): array
    {
        $defaults = config('penilaian_assesment.default_weights');
        $stored = AssessmentSetting::query()
            ->where('key', 'component_weights')
            ->value('value');

        $merged = is_array($stored) ? array_merge($defaults, $stored) : $defaults;

        $wig = (int) ($merged['wig'] ?? 35);
        $program = (int) ($merged['program'] ?? 15);
        // Backward compatibility for settings saved with the old KPI total
        // plus a 70/30 internal split.
        if (is_array($stored) && array_key_exists('kpi', $stored) && ($wig + $program) === 100) {
            $oldKpi = (int) ($stored['kpi'] ?? 50);
            $wig = (int) round($oldKpi * ($wig / 100));
            $program = $oldKpi - $wig;
        }

        return [
            'wig' => $wig,
            'program' => $program,
            'punctuality' => (int) ($merged['punctuality'] ?? 30),
            'accuracy' => (int) ($merged['accuracy'] ?? 0),
            'avicenna' => (int) ($merged['avicenna'] ?? 20),
        ];
    }

    /**
     * @param  array{wig: int, program: int, punctuality: int, accuracy: int, avicenna: int}  $weights
     * @return array{wig: int, program: int, punctuality: int, accuracy: int, avicenna: int}
     */
    public function updateWeights(User $user, array $weights): array
    {
        $normalized = [
            'wig' => max(0, min(100, (int) $weights['wig'])),
            'program' => max(0, min(100, (int) $weights['program'])),
            'punctuality' => max(0, min(100, (int) $weights['punctuality'])),
            'accuracy' => max(0, min(100, (int) $weights['accuracy'])),
            'avicenna' => max(0, min(100, (int) $weights['avicenna'])),
        ];

        AssessmentSetting::query()->updateOrCreate(
            ['key' => 'component_weights'],
            ['value' => $normalized, 'updated_by' => $user->id],
        );

        return $normalized;
    }

    public function updateBoardAccuracy(User $user, string $boardId, int $stars): array
    {
        $clamped = max(1, min(5, $stars));

        AssessmentBoardAccuracy::query()->updateOrCreate(
            ['board_id' => $boardId],
            ['stars' => $clamped, 'updated_by' => $user->id],
        );

        return ['board_id' => $boardId, 'stars' => $clamped];
    }

    public function updateNote(User $user, string $scope, string $targetId, ?string $note): array
    {
        $normalizedNote = (string) ($note ?? '');

        AssessmentNote::query()->updateOrCreate(
            ['scope' => $scope, 'target_id' => $targetId],
            ['note' => $normalizedNote, 'updated_by' => $user->id],
        );

        return ['scope' => $scope, 'target_id' => $targetId, 'note' => $normalizedNote];
    }

    public function getDepartments(User $user): array
    {
        $snapshot = $this->loadWorkspaceSnapshot($user);
        $individualMetrics = $this->computeIndividualRows($snapshot);
        $departmentMetrics = $this->aggregateDepartmentMetrics($individualMetrics['rows']);
        $departmentRows = $this->computeDepartmentRows($snapshot, $departmentMetrics);
        $notes = $this->getNotes('department');
        $weights = $this->getWeights();
        $avicennaReport = $this->avicennaWayController->buildReportData($user, null, true);
        $avicennaLookup = $this->indexAvicennaMembers($avicennaReport);
        $categories = $avicennaReport['categories'] ?? [];
        $finalScoresByDepartment = [];
        foreach ($individualMetrics['rows'] as $individualRow) {
            $member = $this->findAvicennaMember($avicennaLookup, $individualRow['id'], $individualRow['name']);
            $avicenna = $this->computeAvicennaScores($categories, $member);
            $departmentName = $individualRow['department']['name'] ?? 'Tanpa departemen';
            $finalScoresByDepartment[$departmentName][] = $this->computeFinalScore(
                $individualRow['wig_achievement'],
                $this->getAchievement($individualRow['program_achieved_points'], $individualRow['program_allocated_points']),
                $individualRow['punctuality'],
                $individualRow['accuracy'],
                $avicenna['avicenna_score'],
                $weights,
            );
        }

        usort($departmentRows, static fn (array $a, array $b): int =>
            strcasecmp((string) ($a['name'] ?? ''), (string) ($b['name'] ?? ''))
        );
        $canonicalDisciplineByComposition = [];
        foreach ($departmentRows as &$row) {
            $row['note'] = $notes[$row['id']] ?? '';
            $metric = $this->computeDepartmentAvicennaMetric($user, (string) $row['id']);
            if (!array_key_exists($metric['signature'], $canonicalDisciplineByComposition)) {
                $canonicalDisciplineByComposition[$metric['signature']] = $metric['discipline'];
            }
            $row['avicenna_discipline'] = $canonicalDisciplineByComposition[$metric['signature']];
            $scores = $finalScoresByDepartment[$row['name']] ?? [];
            $row['final_score'] = $scores === [] ? 0.0 : array_sum($scores) / count($scores);
        }
        unset($row);

        return [
            'summary' => $this->buildHeroSummary($individualMetrics['rows'], count($departmentRows)),
            'departments' => $departmentRows,
            'can_edit' => $this->canEdit($user),
        ];
    }

    public function getIndividuals(User $user, ?string $month = null): array
    {
        $snapshot = $this->loadWorkspaceSnapshot($user);
        $individualData = $this->computeIndividualRows($snapshot);
        // The Individual tab has no period selector, so keep it consistent with
        // the Avicenna Way dashboard and summarize all available log periods.
        $avicennaReport = $this->avicennaWayController->buildReportData($user, null, true);
        $avicennaLookup = $this->indexAvicennaMembers($avicennaReport);
        $notes = $this->getNotes('individual');
        $categories = $avicennaReport['categories'] ?? [];
        $weights = $this->getWeights();

        $individuals = array_map(function (array $row) use ($avicennaLookup, $categories, $notes, $weights): array {
            $member = $this->findAvicennaMember($avicennaLookup, $row['id'], $row['name']);
            $avicenna = $this->computeAvicennaScores($categories, $member);
            $row['note'] = $notes[$row['id']] ?? '';
            $row['avicenna_summary'] = $this->buildInlineAvicennaSummary($categories, $member);
            $row['avicenna_discipline'] = $avicenna['avicenna_discipline'];
            $row['final_score'] = $this->computeFinalScore(
                $row['wig_achievement'],
                $this->getAchievement($row['program_achieved_points'], $row['program_allocated_points']),
                $row['punctuality'],
                $row['accuracy'],
                $avicenna['avicenna_score'],
                $weights,
            );

            return $row;
        }, $individualData['rows']);

        $departments = collect($individuals)
            ->map(fn (array $row): ?string => $row['department']['name'] ?? null)
            ->filter()
            ->unique()
            ->values()
            ->all();

        return [
            'summary' => $this->buildHeroSummary($individualData['rows'], $individualData['department_count']),
            'departments' => $departments,
            'individuals' => $individuals,
            'avicenna_categories' => $categories,
            'available_months' => $avicennaReport['available_months'] ?? [],
            'can_edit' => $this->canEdit($user),
        ];
    }

    public function getReports(User $user, ?string $month = null): array
    {
        $snapshot = $this->loadWorkspaceSnapshot($user);
        $individualData = $this->computeIndividualRows($snapshot);
        $weights = $this->getWeights();
        $avicennaReport = $this->avicennaWayController->buildReportData($user, null, true);
        $avicennaLookup = $this->indexAvicennaMembers($avicennaReport);
        $categories = $avicennaReport['categories'] ?? [];

        $rows = array_map(function (array $row) use ($avicennaLookup, $categories, $weights): array {
            $member = $this->findAvicennaMember($avicennaLookup, $row['id'], $row['name']);
            $avicenna = $this->computeAvicennaScores($categories, $member);
            $programAchievement = $this->getAchievement($row['program_achieved_points'], $row['program_allocated_points']);
            $finalScore = $this->computeFinalScore(
                $row['wig_achievement'],
                $programAchievement,
                $row['punctuality'],
                $row['accuracy'],
                $avicenna['avicenna_score'],
                $weights,
            );

            return array_merge($row, $avicenna, ['final_score' => $finalScore]);
        }, $individualData['rows']);

        usort($rows, static fn (array $a, array $b): int =>
            ($b['final_score'] <=> $a['final_score'])
            ?: ($b['combined_achievement'] <=> $a['combined_achievement'])
        );

        return [
            'summary' => $this->buildHeroSummary($individualData['rows'], $individualData['department_count']),
            'rows' => $rows,
            'weights' => $weights,
            'categories' => $categories,
            'available_months' => $avicennaReport['available_months'] ?? [],
            'month' => $avicennaReport['month'] ?? ($month ?? 'all'),
            'can_edit' => $this->canEdit($user),
        ];
    }

    public function getReportDetails(
        User $user,
        string $scope,
        string $targetId,
        ?string $month = null,
    ): array {
        $snapshot = $this->loadWorkspaceSnapshot($user);
        $scopedTasks = $this->resolveScopedTasks($snapshot, $scope, $targetId);
        $taskDetails = $this->buildReportTaskDetails($scopedTasks, $snapshot);

        $completedBoardIds = [];
        foreach ($taskDetails as $detail) {
            if ($detail['status'] === 'Selesai' && $detail['board_id'] !== '') {
                $completedBoardIds[$detail['board_id']] = true;
            }
        }
        $completedBoardIds = array_keys($completedBoardIds);

        $ratings = [];
        foreach ($completedBoardIds as $boardId) {
            $ratings[$boardId] = $this->getBoardStars($boardId, $snapshot['board_accuracy_ratings']);
        }

        $memberId = $scope === 'individual' ? $targetId : '';
        $avicennaReport = $this->avicennaWayController->buildReportData($user, null, true, $memberId);
        $member = $this->resolveAvicennaMemberForDetails($avicennaReport, $snapshot, $scope, $targetId);

        return [
            'tasks' => $taskDetails,
            'completed_board_ids' => $completedBoardIds,
            'board_accuracy_ratings' => $ratings,
            'weights' => $this->getWeights(),
            'avicenna' => [
                'categories' => $avicennaReport['categories'] ?? [],
                'available_months' => $avicennaReport['available_months'] ?? [],
                'month' => $avicennaReport['month'] ?? ($month ?? 'all'),
                'member' => $member,
            ],
            'can_edit' => $this->canEdit($user),
        ];
    }

    private function loadWorkspaceSnapshot(User $user): array
    {
        $visibleDepartmentIds = DepartmentVisibility::ids($user);
        $visibleBoardIds = $visibleDepartmentIds !== null
            ? (DepartmentVisibility::visibleBoardIds($user) ?? [])
            : null;

        $boards = $this->queryBoards($visibleDepartmentIds);
        $kpis = $this->queryKpis($visibleDepartmentIds);
        $tasks = $this->queryTasks($visibleDepartmentIds, $visibleBoardIds);
        $collaboratorsByTask = $this->loadTaskCollaborators($tasks->pluck('id')->all());
        $users = $this->queryUsers($visibleDepartmentIds, $collaboratorsByTask);

        $usersById = $users->keyBy('id');
        $boardsById = $boards->keyBy('id');
        $kpisById = $kpis->keyBy('id');

        $tasksByBoardId = [];
        $tasksByUserId = [];
        foreach ($tasks as $task) {
            $task->setAppends(['recurrence_count']);
            $collaboratorIds = $collaboratorsByTask[$task->id] ?? [];
            $task->setAttribute('participant_ids', $this->resolveParticipantIds($task, $collaboratorIds));

            if ($task->board_id) {
                $tasksByBoardId[$task->board_id][] = $task;
            }
            foreach ($task->getAttribute('participant_ids') as $participantId) {
                $tasksByUserId[$participantId][] = $task;
            }
        }

        return [
            'users' => $users,
            'users_by_id' => $usersById,
            'boards' => $boards,
            'boards_by_id' => $boardsById,
            'kpis' => $kpis,
            'kpis_by_id' => $kpisById,
            'tasks' => $tasks,
            'tasks_by_board_id' => $tasksByBoardId,
            'tasks_by_user_id' => $tasksByUserId,
            'board_accuracy_ratings' => AssessmentBoardAccuracy::query()->pluck('stars', 'board_id')->all(),
        ];
    }

    private function queryBoards(?array $visibleDepartmentIds): Collection
    {
        $query = Board::with(['department:id,name', 'kpi:id,title'])
            ->select(['id', 'title', 'kpi_id', 'department_id', 'start_date', 'bobot_board']);

        if ($visibleDepartmentIds !== null) {
            $kpiIds = Kpi::query()->whereIn('department_id', $visibleDepartmentIds)->pluck('id')->all();
            $query->where(function ($boardQuery) use ($visibleDepartmentIds, $kpiIds): void {
                $boardQuery->whereIn('department_id', $visibleDepartmentIds);
                if ($kpiIds !== []) {
                    $boardQuery->orWhereIn('kpi_id', $kpiIds);
                }
            });
        }

        return $query->get();
    }

    private function queryKpis(?array $visibleDepartmentIds): Collection
    {
        $query = Kpi::with(['department:id,name'])->select(['id', 'title', 'department_id']);
        if ($visibleDepartmentIds !== null) {
            $query->whereIn('department_id', $visibleDepartmentIds);
        }

        return $query->get();
    }

    private function queryTasks(?array $visibleDepartmentIds, ?array $visibleBoardIds): Collection
    {
        $query = Task::query()->select([
            'id', 'title', 'pic_id', 'board_id', 'request_date',
            'due_date', 'end_date', 'recurrence', 'recurrence_statuses',
            'column_id', 'priority',
        ]);

        if ($visibleDepartmentIds !== null) {
            $query->where(function ($taskQuery) use ($visibleDepartmentIds, $visibleBoardIds): void {
                $taskQuery->whereIn('department_id', $visibleDepartmentIds);
                if ($visibleBoardIds !== null && $visibleBoardIds !== []) {
                    $taskQuery->orWhereIn('board_id', $visibleBoardIds);
                }
            });
        }

        return $query->get();
    }

    /**
     * @param  list<string>  $taskIds
     * @return array<string, list<string>>
     */
    private function loadTaskCollaborators(array $taskIds): array
    {
        if ($taskIds === []) {
            return [];
        }

        return DB::table('task_user')
            ->whereIn('task_id', $taskIds)
            ->get(['task_id', 'user_id'])
            ->groupBy('task_id')
            ->map(fn (Collection $rows): array => $rows->pluck('user_id')->values()->all())
            ->all();
    }

    /**
     * @param  array<string, list<string>>  $collaboratorsByTask
     */
    private function queryUsers(?array $visibleDepartmentIds, array $collaboratorsByTask): Collection
    {
        $query = User::with(['role:id,name', 'department:id,name'])
            ->select(['id', 'name', 'email', 'role_id', 'department_id']);

        if ($visibleDepartmentIds !== null) {
            $collaboratorIds = [];
            foreach ($collaboratorsByTask as $userIds) {
                foreach ($userIds as $userId) {
                    $collaboratorIds[$userId] = true;
                }
            }
            $uniqueCollaborators = array_keys($collaboratorIds);

            $query->where(function ($userQuery) use ($visibleDepartmentIds, $uniqueCollaborators): void {
                $userQuery->whereIn('department_id', $visibleDepartmentIds);
                if ($uniqueCollaborators !== []) {
                    $userQuery->orWhereIn('id', $uniqueCollaborators);
                }
            });
        }

        return $query->get();
    }

    private function computeIndividualRows(array $snapshot): array
    {
        $calculations = [];
        $departmentIds = [];

        foreach ($snapshot['users'] as $user) {
            $calculations[$user->id] = $this->createEmptyIndividualAccumulator();
            if ($user->department_id) {
                $departmentIds[$user->department_id] = true;
            }
        }

        foreach ($snapshot['kpis'] as $kpi) {
            if ($kpi->department_id) {
                $departmentIds[$kpi->department_id] = true;
            }
            foreach ($snapshot['users'] as $user) {
                if (!$kpi->department_id || $user->department_id !== $kpi->department_id) {
                    continue;
                }
                if (!isset($calculations[$user->id]['wig_breakdown'][$kpi->id])) {
                    $calculations[$user->id]['wig_breakdown'][$kpi->id] = [
                        'id' => $kpi->id,
                        'name' => $kpi->title ?: 'WIG tanpa nama',
                        'allocated_points' => 0.0,
                        'achieved_points' => 0.0,
                        'progress' => 0.0,
                        'boards' => [],
                    ];
                }
            }
        }

        foreach ($snapshot['boards'] as $board) {
            $boardTasks = $snapshot['tasks_by_board_id'][$board->id] ?? [];
            $isWig = (bool) $board->kpi_id;

            if ($isWig && $board->department_id) {
                $departmentIds[$board->department_id] = true;
                foreach ($snapshot['users'] as $user) {
                    if ($user->department_id === $board->department_id) {
                        $this->addWigBreakdown($calculations[$user->id]['wig_breakdown'], $board, 0.0, 0.0);
                    }
                }
            }

            $boardWeight = (float) ($board->bobot_board ?? 0);
            $totalPriorityWeight = $this->getBoardTotalPriorityWeight($boardTasks);

            foreach ($boardTasks as $task) {
                $participants = $task->getAttribute('participant_ids') ?? [];
                if ($participants === []) {
                    continue;
                }

                $occurrence = $this->getTaskOccurrenceBreakdown($task);
                $taskPoints = $this->getBoardTaskPoints($task, $boardWeight, $totalPriorityWeight);
                $achievedPoints = $taskPoints * ($occurrence['done_occurrences'] / $occurrence['occurrence_count']);

                foreach ($participants as $participantId) {
                    if (!isset($calculations[$participantId])) {
                        $calculations[$participantId] = $this->createEmptyIndividualAccumulator();
                    }

                    $row = &$calculations[$participantId];
                    $row['total_jobs'] += $occurrence['occurrence_count'];
                    $row['done_jobs'] += $occurrence['done_occurrences'];
                    $row['progress_jobs'] += $occurrence['progress_occurrences'];
                    $row['new_jobs'] += $occurrence['new_occurrences'];
                    $row['allocated_points'] += $taskPoints;
                    $row['achieved_points'] += $achievedPoints;

                    if ($isWig) {
                        $row['wig_allocated_points'] += $taskPoints;
                        $row['wig_achieved_points'] += $achievedPoints;
                        $this->addWigBreakdown($row['wig_breakdown'], $board, $taskPoints, $achievedPoints);
                    } else {
                        $row['program_allocated_points'] += $taskPoints;
                        $row['program_achieved_points'] += $achievedPoints;
                    }
                    unset($row);
                }
            }
        }

        $rows = [];
        foreach ($snapshot['users'] as $user) {
            $calc = $calculations[$user->id];
            $reportStats = $this->computeUserTaskReportMetrics(
                $snapshot['tasks_by_user_id'][$user->id] ?? [],
                $snapshot['boards_by_id'],
                $snapshot['board_accuracy_ratings'],
            );
            $combinedAchievement = $this->getWeightedKpiAchievement(
                $calc['wig_achieved_points'],
                $calc['wig_allocated_points'],
                $calc['program_achieved_points'],
                $calc['program_allocated_points'],
            );

            $wigBreakdown = array_values(array_map(function (array $wig): array {
                $wig['boards'] = array_values($wig['boards']);
                return $wig;
            }, $calc['wig_breakdown']));
            usort($wigBreakdown, static fn (array $a, array $b): int => $b['achieved_points'] <=> $a['achieved_points']);

            $rows[] = [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ? ['id' => $user->role->id, 'name' => $user->role->name] : null,
                'department' => $user->department ? ['id' => $user->department->id, 'name' => $user->department->name] : null,
                'total_jobs' => $calc['total_jobs'],
                'new_jobs' => $calc['new_jobs'],
                'progress_jobs' => $calc['progress_jobs'],
                'done_jobs' => $calc['done_jobs'],
                'allocated_points' => $calc['allocated_points'],
                'achieved_points' => $calc['achieved_points'],
                'achievement' => $combinedAchievement,
                'wig_allocated_points' => $calc['wig_allocated_points'],
                'wig_achieved_points' => $calc['wig_achieved_points'],
                'program_allocated_points' => $calc['program_allocated_points'],
                'program_achieved_points' => $calc['program_achieved_points'],
                'combined_allocated_points' => $calc['allocated_points'],
                'combined_achieved_points' => $calc['achieved_points'],
                'wig_achievement' => $this->getAchievement($calc['wig_achieved_points'], $calc['wig_allocated_points']),
                'combined_achievement' => $combinedAchievement,
                'wig_breakdown' => $wigBreakdown,
                'wig_jobs' => $reportStats['wig_jobs'],
                'program_jobs' => $reportStats['program_jobs'],
                'punctuality' => $reportStats['punctuality'],
                'punctuality_completed' => $reportStats['punctuality_completed'],
                'punctuality_total' => $reportStats['punctuality_total'],
                'accuracy' => $reportStats['accuracy'],
            ];
        }

        usort($rows, static fn (array $a, array $b): int => $b['achieved_points'] <=> $a['achieved_points']);

        return [
            'rows' => $rows,
            'department_count' => count($departmentIds),
        ];
    }

    private function computeDepartmentRows(array $snapshot, array $departmentMetrics): array
    {
        $calculations = [];
        $names = [];

        foreach ($snapshot['kpis'] as $kpi) {
            if (!$kpi->department_id) {
                continue;
            }
            if (!isset($calculations[$kpi->department_id])) {
                $calculations[$kpi->department_id] = $this->createEmptyDepartmentAccumulator();
            }
            if (!isset($calculations[$kpi->department_id]['wig_breakdown'][$kpi->id])) {
                $calculations[$kpi->department_id]['wig_breakdown'][$kpi->id] = [
                    'id' => $kpi->id,
                    'name' => $kpi->title ?: 'WIG tanpa nama',
                    'allocated_points' => 0.0,
                    'achieved_points' => 0.0,
                    'progress' => 0.0,
                    'boards' => [],
                ];
            }
            $names[$kpi->department_id] = $kpi->department?->name ?: 'Tanpa departemen';
        }

        foreach ($snapshot['boards'] as $board) {
            $boardTasks = $snapshot['tasks_by_board_id'][$board->id] ?? [];
            $isWigBoard = (bool) $board->kpi_id;
            $boardWeight = (float) ($board->bobot_board ?? 0);
            $totalPriorityWeight = $this->getBoardTotalPriorityWeight($boardTasks);

            if ($isWigBoard && $board->department_id) {
                if (!isset($calculations[$board->department_id])) {
                    $calculations[$board->department_id] = $this->createEmptyDepartmentAccumulator();
                }
                $this->addWigBreakdown($calculations[$board->department_id]['wig_breakdown'], $board, 0.0, 0.0);
                $names[$board->department_id] = $board->department?->name ?: 'Tanpa departemen';
            }

            foreach ($boardTasks as $task) {
                $participants = $task->getAttribute('participant_ids') ?? [];
                if ($participants === []) {
                    continue;
                }

                $occurrence = $this->getTaskOccurrenceBreakdown($task);
                $taskPoints = $this->getBoardTaskPoints($task, $boardWeight, $totalPriorityWeight);
                $achievedPoints = $taskPoints * ($occurrence['done_occurrences'] / $occurrence['occurrence_count']);

                foreach ($participants as $participantId) {
                    $user = $snapshot['users_by_id']->get($participantId);
                    $userDepartmentId = $user?->department_id;
                    $userDepartmentName = $user?->department?->name;

                    $departmentId = $isWigBoard
                        ? ($board->department_id ?: $userDepartmentId ?: 'unassigned')
                        : ($userDepartmentId ?: $board->department_id ?: 'unassigned');
                    $departmentName = $isWigBoard
                        ? ($board->department?->name ?: $userDepartmentName ?: 'Tanpa departemen')
                        : ($userDepartmentName ?: $board->department?->name ?: 'Tanpa departemen');

                    if (!isset($calculations[$departmentId])) {
                        $calculations[$departmentId] = $this->createEmptyDepartmentAccumulator();
                    }

                    $current = &$calculations[$departmentId];
                    $current['people_ids'][$participantId] = true;
                    $current['total_jobs'] += $occurrence['occurrence_count'];
                    $current['new_jobs'] += $occurrence['new_occurrences'];
                    $current['progress_jobs'] += $occurrence['progress_occurrences'];
                    $current['done_jobs'] += $occurrence['done_occurrences'];

                    if ($isWigBoard) {
                        $current['wig_allocated_points'] += $taskPoints;
                        $current['wig_achieved_points'] += $achievedPoints;
                        $this->addWigBreakdown($current['wig_breakdown'], $board, $taskPoints, $achievedPoints);
                    } else {
                        $current['allocated_points'] += $taskPoints;
                        $current['achieved_points'] += $achievedPoints;
                        $current['program_allocated_points'] += $taskPoints;
                        $current['program_achieved_points'] += $achievedPoints;
                    }
                    unset($current);

                    $names[$departmentId] = $departmentName;
                }
            }
        }

        $rows = [];
        foreach ($calculations as $id => $calc) {
            $name = $names[$id] ?? 'Tanpa departemen';
            $combinedAllocated = $calc['wig_allocated_points'] + $calc['allocated_points'];
            $combinedAchieved = $calc['wig_achieved_points'] + $calc['achieved_points'];
            $combinedAchievement = $this->getWeightedKpiAchievement(
                $calc['wig_achieved_points'],
                $calc['wig_allocated_points'],
                $calc['program_achieved_points'],
                $calc['program_allocated_points'],
            );

            $wigBreakdown = array_values(array_map(function (array $wig): array {
                $wig['boards'] = array_values($wig['boards']);
                return $wig;
            }, $calc['wig_breakdown']));
            usort($wigBreakdown, static fn (array $a, array $b): int => $b['achieved_points'] <=> $a['achieved_points']);

            $metrics = $departmentMetrics[$name] ?? ['punctuality' => 0.0, 'accuracy' => 0.0];

            $rows[] = [
                'id' => $id,
                'name' => $name,
                'people' => count($calc['people_ids']),
                'total_jobs' => $calc['total_jobs'],
                'new_jobs' => $calc['new_jobs'],
                'progress_jobs' => $calc['progress_jobs'],
                'done_jobs' => $calc['done_jobs'],
                'allocated_points' => $combinedAllocated,
                'achieved_points' => $combinedAchieved,
                'achievement' => $combinedAchievement,
                'wig_allocated_points' => $calc['wig_allocated_points'],
                'wig_achieved_points' => $calc['wig_achieved_points'],
                'program_allocated_points' => $calc['program_allocated_points'],
                'program_achieved_points' => $calc['program_achieved_points'],
                'combined_allocated_points' => $combinedAllocated,
                'combined_achieved_points' => $combinedAchieved,
                'wig_achievement' => $this->getAchievement($calc['wig_achieved_points'], $calc['wig_allocated_points']),
                'combined_achievement' => $combinedAchievement,
                'wig_breakdown' => $wigBreakdown,
                'punctuality' => $metrics['punctuality'],
                'accuracy' => $metrics['accuracy'],
            ];
        }

        usort($rows, static fn (array $a, array $b): int => $b['combined_achieved_points'] <=> $a['combined_achieved_points']);

        return $rows;
    }

    private function aggregateDepartmentMetrics(array $individualRows): array
    {
        $grouped = [];
        foreach ($individualRows as $row) {
            $departmentName = $row['department']['name'] ?? 'Tanpa departemen';
            if (!isset($grouped[$departmentName])) {
                $grouped[$departmentName] = ['punctuality' => 0.0, 'accuracy' => 0.0, 'count' => 0];
            }
            $grouped[$departmentName]['punctuality'] += $row['punctuality'];
            $grouped[$departmentName]['accuracy'] += $row['accuracy'];
            $grouped[$departmentName]['count']++;
        }

        $result = [];
        foreach ($grouped as $name => $values) {
            $count = $values['count'];
            $result[$name] = [
                'punctuality' => $count > 0 ? $values['punctuality'] / $count : 0.0,
                'accuracy' => $count > 0 ? $values['accuracy'] / $count : 0.0,
            ];
        }

        return $result;
    }

    private function computeUserTaskReportMetrics(
        array $tasks,
        Collection $boardsById,
        array $boardAccuracyRatings,
    ): array {
        $wigJobs = 0;
        $programJobs = 0;
        $punctualityTotal = 0;
        $punctualityCompleted = 0;
        $completedBoardIds = [];

        foreach ($tasks as $task) {
            $board = $task->board_id ? $boardsById->get($task->board_id) : null;
            $isWig = (bool) ($board?->kpi_id);
            $occurrence = $this->getTaskOccurrenceBreakdown($task);
            $occurrenceCount = $occurrence['occurrence_count'];
            $doneOccurrences = $occurrence['done_occurrences'];

            if ($isWig) {
                $wigJobs += $occurrenceCount;
            } else {
                $programJobs += $occurrenceCount;
            }

            if ($doneOccurrences === $occurrenceCount && $task->board_id) {
                $completedBoardIds[$task->board_id] = true;
            }

            if ($task->due_date) {
                $punctualityTotal += $occurrenceCount;
                if ($doneOccurrences > 0 && $task->end_date && $task->end_date->getTimestamp() <= $task->due_date->getTimestamp()) {
                    $punctualityCompleted += $doneOccurrences;
                }
            }
        }

        $punctuality = $punctualityTotal > 0 ? min(100.0, ($punctualityCompleted / $punctualityTotal) * 100) : 0.0;
        $boardIds = array_keys($completedBoardIds);
        $accuracy = 0.0;
        if ($boardIds !== []) {
            $totalPoints = 0;
            foreach ($boardIds as $boardId) {
                $totalPoints += $this->getBoardStars($boardId, $boardAccuracyRatings) * 20;
            }
            $accuracy = $totalPoints / count($boardIds);
        }

        return [
            'wig_jobs' => $wigJobs,
            'program_jobs' => $programJobs,
            'punctuality' => $punctuality,
            'punctuality_completed' => $punctualityCompleted,
            'punctuality_total' => $punctualityTotal,
            'accuracy' => $accuracy,
        ];
    }

    private function resolveScopedTasks(array $snapshot, string $scope, string $targetId): array
    {
        if ($scope === 'individual') {
            return $snapshot['tasks_by_user_id'][$targetId] ?? [];
        }

        $result = [];
        foreach ($snapshot['tasks'] as $task) {
            $board = $task->board_id ? $snapshot['boards_by_id']->get($task->board_id) : null;
            if ($board?->kpi_id) {
                $deptMatches = $board->department_id === $targetId
                    || ($board->department?->name ?: 'Tanpa departemen') === $targetId;
                if ($deptMatches) {
                    $result[] = $task;
                }
                continue;
            }

            foreach ($task->getAttribute('participant_ids') ?? [] as $participantId) {
                $user = $snapshot['users_by_id']->get($participantId);
                $deptMatches = $user?->department_id === $targetId
                    || ($user?->department?->name ?: 'Tanpa departemen') === $targetId;
                if ($deptMatches) {
                    $result[] = $task;
                    break;
                }
            }
        }

        return $result;
    }

    private function buildReportTaskDetails(array $scopedTasks, array $snapshot): array
    {
        $details = [];
        foreach ($scopedTasks as $task) {
            $board = $task->board_id ? $snapshot['boards_by_id']->get($task->board_id) : null;
            $isWig = (bool) ($board?->kpi_id);
            $occurrence = $this->getTaskOccurrenceBreakdown($task);
            $occurrenceCount = $occurrence['occurrence_count'];
            $doneOccurrences = $occurrence['done_occurrences'];
            $progressOccurrences = $occurrence['progress_occurrences'];

            $status = $doneOccurrences === $occurrenceCount
                ? 'Selesai'
                : ($progressOccurrences > 0 ? 'Proses' : 'Belum selesai');

            $boardTasks = $board ? ($snapshot['tasks_by_board_id'][$board->id] ?? []) : [];
            $totalPriorityWeight = $this->getBoardTotalPriorityWeight($boardTasks);
            $weight = $this->getBoardTaskPoints($task, (float) ($board?->bobot_board ?? 0), $totalPriorityWeight);

            $startDate = $board?->start_date ?: $task->due_date;
            $endDate = $task->end_date ?: $task->due_date;
            $kpi = $board?->kpi_id ? $snapshot['kpis_by_id']->get($board->kpi_id) : null;

            $details[] = [
                'id' => $task->id,
                'board_id' => $board?->id ?: ($task->board_id ?: ''),
                'title' => $task->title,
                'category' => $isWig ? 'WIG' : 'Program Kerja',
                'wig_title' => $isWig ? ($board?->kpi?->title ?: $kpi?->title ?: 'WIG Utama') : '-',
                'board_title' => $board?->title ?: 'Lead Measure',
                'weight' => $weight,
                'occurrence_count' => $occurrenceCount,
                'done_occurrences' => $doneOccurrences,
                'status' => $status,
                'duration' => $this->formatDuration($startDate, $endDate),
            ];
        }

        return $details;
    }

    private function resolveAvicennaMemberForDetails(
        array $avicennaReport,
        array $snapshot,
        string $scope,
        string $targetId,
    ): ?array {
        $lookup = $this->indexAvicennaMembers($avicennaReport);
        if ($scope === 'individual') {
            $user = $snapshot['users_by_id']->get($targetId);
            return $this->findAvicennaMember($lookup, $targetId, (string) ($user?->name ?? ''));
        }

        return $lookup['by_department'][$targetId] ?? null;
    }

    private function indexAvicennaMembers(array $avicennaReport): array
    {
        $byId = [];
        $byName = [];
        $byDepartment = [];

        foreach ($avicennaReport['roles'] ?? [] as $role) {
            foreach ($role['members'] ?? [] as $member) {
                if (!empty($member['id'])) {
                    $byId[$member['id']] = $member;
                }
                if (!empty($member['name'])) {
                    $byName[strtolower(trim((string) $member['name']))] = $member;
                }
                $deptName = $member['department']['name'] ?? null;
                if ($deptName && !isset($byDepartment[$deptName])) {
                    $byDepartment[$deptName] = $member;
                }
            }
        }

        return [
            'by_id' => $byId,
            'by_name' => $byName,
            'by_department' => $byDepartment,
        ];
    }

    private function findAvicennaMember(array $lookup, string $userId, string $userName): ?array
    {
        return $lookup['by_id'][$userId]
            ?? $lookup['by_name'][strtolower(trim($userName))]
            ?? null;
    }

    private function buildInlineAvicennaSummary(array $categories, ?array $member): ?array
    {
        if (!$member) {
            return null;
        }

        $totalLogs = 0;
        $totalFavorites = 0;
        $byCategory = [];

        foreach ($categories as $category) {
            $stats = $this->getAvicennaStats($member['categories'] ?? [], $category);
            $entries = (int) ($stats['entries'] ?? 0);
            $favorites = (int) ($stats['favorite_points'] ?? 0);
            $totalLogs += $entries;
            $totalFavorites += $favorites;
            $byCategory[] = [
                'category' => $category,
                'entries' => $entries,
                'favorite_points' => $favorites,
            ];
        }

        return [
            'total_logs' => $totalLogs,
            'total_favorites' => $totalFavorites,
            'by_category' => $byCategory,
        ];
    }

    private function computeAvicennaScores(array $categories, ?array $member): array
    {
        $perCategoryMax = max(1, (int) config('penilaian_assesment.favorite_points_per_category', 5));
        $favoriteMaximum = max(1, count($categories ?: array_fill(0, 5, '')) * $perCategoryMax);
        $logged = 0;
        $expected = 0;
        $favorites = 0;

        foreach ($categories as $category) {
            $stats = $this->getAvicennaStats($member['categories'] ?? [], $category);
            $loggedCount = (int) ($stats['logged_count'] ?? 0);
            $missingCount = count($stats['missing_dates'] ?? []);
            $logged += $loggedCount;
            $expected += $loggedCount + $missingCount;
            $favorites += (int) ($stats['favorite_points'] ?? 0);
        }

        $discipline = $expected > 0 ? min(100.0, ($logged / $expected) * 100) : 0.0;
        $favoriteScore = min(100.0, ($favorites / $favoriteMaximum) * 100);
        $disciplineSplit = (float) config('penilaian_assesment.avicenna_split.discipline', 0.7);
        $favoriteSplit = (float) config('penilaian_assesment.avicenna_split.favorite', 0.3);

        return [
            'avicenna_favorites' => $favorites,
            'avicenna_discipline' => $discipline,
            'avicenna_favorite_score' => $favoriteScore,
            'avicenna_score' => ($discipline * $disciplineSplit) + ($favoriteScore * $favoriteSplit),
        ];
    }

    private function computeFinalScore(
        float $wigAchievement,
        float $programAchievement,
        float $punctuality,
        float $accuracy,
        float $avicennaScore,
        array $weights,
    ): float {
        return ($wigAchievement * ($weights['wig'] / 100))
            + ($programAchievement * ($weights['program'] / 100))
            + ($punctuality * ($weights['punctuality'] / 100))
            + ($accuracy * ($weights['accuracy'] / 100))
            + ($avicennaScore * ($weights['avicenna'] / 100));
    }

    private function computeDepartmentAvicennaMetric(User $user, string $departmentId): array
    {
        $report = $this->avicennaWayController->buildReportData($user, null, false, '', $departmentId);
        $logged = 0;
        $expected = 0;

        $composition = [];
        foreach (['Integritas', 'Profesional', 'Adaptif', 'Dedikatif', 'Sinergi'] as $category) {
            $stats = $report['category_totals'][$category] ?? [];
            $composition[$category] = [
                'logs' => (int) ($stats['entries'] ?? 0),
                'favorites' => (int) ($stats['favorite_points'] ?? 0),
            ];
        }

        foreach ($report['roles'] ?? [] as $role) {
            foreach ($role['members'] ?? [] as $member) {
                foreach ($member['categories'] ?? [] as $stats) {
                    $loggedCount = count($stats['dates'] ?? []);
                    $missingCount = count($stats['missing_dates'] ?? []);
                    $logged += $loggedCount;
                    $expected += $loggedCount + $missingCount;
                }
            }
        }

        return [
            'discipline' => $expected > 0 ? min(100.0, ($logged / $expected) * 100) : 0.0,
            'signature' => json_encode($composition),
        ];
    }

    private function getAvicennaStats(array $categories, string $category): array
    {
        if (isset($categories[$category])) {
            return $categories[$category];
        }

        foreach ($categories as $key => $stats) {
            if (strtolower((string) $key) === strtolower($category)) {
                return $stats;
            }
        }

        return ['entries' => 0, 'favorite_points' => 0, 'logged_count' => 0, 'missing_dates' => []];
    }

    /**
     * @return list<string>
     */
    private function resolveParticipantIds(Task $task, array $collaboratorIds): array
    {
        $ids = [];
        if ($task->pic_id) {
            $ids[$task->pic_id] = true;
        }
        foreach ($collaboratorIds as $collaboratorId) {
            if ($collaboratorId) {
                $ids[$collaboratorId] = true;
            }
        }

        return array_keys($ids);
    }

    private function getTaskPriorityWeight(Task $task, array $weights): int
    {
        $priority = strtolower((string) ($task->priority ?: 'low'));
        return (int) ($weights[$priority] ?? 1);
    }

    private function getBoardTotalPriorityWeight(array $tasks): int
    {
        $weights = config('penilaian_assesment.priority_weights');
        $sum = 0;

        foreach ($tasks as $task) {
            $priorityWeight = $this->getTaskPriorityWeight($task, $weights);
            $occurrences = max(1, (int) $task->recurrence_count);
            $sum += $priorityWeight * $occurrences;
        }

        return $sum;
    }

    private function getBoardTaskPoints(Task $task, float $boardWeight, int $totalPriorityWeight): float
    {
        if ($totalPriorityWeight <= 0) {
            return 0.0;
        }

        $weights = config('penilaian_assesment.priority_weights');
        $priorityWeight = $this->getTaskPriorityWeight($task, $weights);
        $occurrences = max(1, (int) $task->recurrence_count);

        return $boardWeight > 0
            ? (($priorityWeight * $occurrences) / $totalPriorityWeight) * $boardWeight
            : (float) ($priorityWeight * $occurrences);
    }

    private function getTaskOccurrenceBreakdown(Task $task): array
    {
        $status = $task->column_id ?: 'new';
        $occurrenceCount = max(1, (int) $task->recurrence_count);
        $statuses = is_array($task->recurrence_statuses) ? array_values($task->recurrence_statuses) : [];
        $missing = max(0, $occurrenceCount - count($statuses));

        $doneExplicit = 0;
        $progressExplicit = 0;
        foreach ($statuses as $entry) {
            $value = is_array($entry) ? ($entry['status'] ?? null) : $entry;
            if ($value === 'done') {
                $doneExplicit++;
            } elseif ($value === 'progress') {
                $progressExplicit++;
            }
        }

        $doneOccurrences = $doneExplicit + ($status === 'done' ? $missing : 0);
        $progressOccurrences = $progressExplicit + ($status === 'progress' ? $missing : 0);
        $newOccurrences = max(0, $occurrenceCount - $doneOccurrences - $progressOccurrences);

        return [
            'occurrence_count' => $occurrenceCount,
            'done_occurrences' => $doneOccurrences,
            'progress_occurrences' => $progressOccurrences,
            'new_occurrences' => $newOccurrences,
        ];
    }

    private function getAchievement(float $achieved, float $allocated): float
    {
        return $allocated > 0 ? min(100.0, ($achieved / $allocated) * 100) : 0.0;
    }

    private function getWeightedKpiAchievement(
        float $wigAchieved,
        float $wigAllocated,
        float $programAchieved,
        float $programAllocated,
    ): float {
        $wigScore = $this->getAchievement($wigAchieved, $wigAllocated);
        $programScore = $this->getAchievement($programAchieved, $programAllocated);

        if ($wigAllocated > 0 && $programAllocated > 0) {
            $kpiWeights = $this->getWeights();
            $splitTotal = max(1, $kpiWeights['wig'] + $kpiWeights['program']);
            $wigSplit = $kpiWeights['wig'] / $splitTotal;
            $programSplit = $kpiWeights['program'] / $splitTotal;
            return ($wigScore * $wigSplit) + ($programScore * $programSplit);
        }

        if ($wigAllocated > 0) {
            return $wigScore;
        }

        return $programAllocated > 0 ? $programScore : 0.0;
    }

    private function addWigBreakdown(array &$breakdown, Board $board, float $allocatedPoints, float $achievedPoints): void
    {
        $wigId = $board->kpi?->id ?: $board->kpi_id;
        if (!$wigId) {
            return;
        }

        if (!isset($breakdown[$wigId])) {
            $breakdown[$wigId] = [
                'id' => $wigId,
                'name' => $board->kpi?->title ?: 'WIG tanpa nama',
                'allocated_points' => 0.0,
                'achieved_points' => 0.0,
                'progress' => 0.0,
                'boards' => [],
            ];
        }

        $breakdown[$wigId]['allocated_points'] += $allocatedPoints;
        $breakdown[$wigId]['achieved_points'] += $achievedPoints;
        $breakdown[$wigId]['progress'] = $this->getAchievement(
            $breakdown[$wigId]['achieved_points'],
            $breakdown[$wigId]['allocated_points'],
        );

        if (!isset($breakdown[$wigId]['boards'][$board->id])) {
            $breakdown[$wigId]['boards'][$board->id] = [
                'id' => $board->id,
                'name' => $board->title ?: 'Board tanpa nama',
                'allocated_points' => 0.0,
                'achieved_points' => 0.0,
                'progress' => 0.0,
            ];
        }

        $breakdown[$wigId]['boards'][$board->id]['allocated_points'] += $allocatedPoints;
        $breakdown[$wigId]['boards'][$board->id]['achieved_points'] += $achievedPoints;
        $breakdown[$wigId]['boards'][$board->id]['progress'] = $this->getAchievement(
            $breakdown[$wigId]['boards'][$board->id]['achieved_points'],
            $breakdown[$wigId]['boards'][$board->id]['allocated_points'],
        );
    }

    private function getBoardStars(string $boardId, array $ratings): int
    {
        $defaultStars = (int) config('penilaian_assesment.default_accuracy_stars', 5);
        return max(1, min(5, (int) ($ratings[$boardId] ?? $defaultStars)));
    }

    private function getNotes(string $scope): array
    {
        return AssessmentNote::query()
            ->where('scope', $scope)
            ->pluck('note', 'target_id')
            ->all();
    }

    private function buildHeroSummary(array $individualRows, int $departmentCount): array
    {
        $jobs = 0;
        $done = 0;
        $achieved = 0.0;

        foreach ($individualRows as $row) {
            $jobs += $row['total_jobs'];
            $done += $row['done_jobs'];
            $achieved += $row['achieved_points'];
        }

        return [
            'employees' => count($individualRows),
            'jobs' => $jobs,
            'done' => $done,
            'achieved_points' => $achieved,
            'departments' => $departmentCount,
        ];
    }

    private function createEmptyIndividualAccumulator(): array
    {
        return [
            'total_jobs' => 0,
            'new_jobs' => 0,
            'progress_jobs' => 0,
            'done_jobs' => 0,
            'allocated_points' => 0.0,
            'achieved_points' => 0.0,
            'wig_allocated_points' => 0.0,
            'wig_achieved_points' => 0.0,
            'program_allocated_points' => 0.0,
            'program_achieved_points' => 0.0,
            'wig_breakdown' => [],
        ];
    }

    private function createEmptyDepartmentAccumulator(): array
    {
        return [
            'people_ids' => [],
            'total_jobs' => 0,
            'new_jobs' => 0,
            'progress_jobs' => 0,
            'done_jobs' => 0,
            'allocated_points' => 0.0,
            'achieved_points' => 0.0,
            'wig_allocated_points' => 0.0,
            'wig_achieved_points' => 0.0,
            'program_allocated_points' => 0.0,
            'program_achieved_points' => 0.0,
            'wig_breakdown' => [],
        ];
    }

    private function formatDuration(?CarbonInterface $start, ?CarbonInterface $end): string
    {
        $startLabel = $this->formatIndoDate($start);
        $endLabel = $this->formatIndoDate($end);
        if (!$start || !$end) {
            return "{$startLabel} - {$endLabel} (Belum lengkap)";
        }

        $days = max(0, (int) ceil(($end->getTimestamp() - $start->getTimestamp()) / 86400));
        return "{$startLabel} - {$endLabel} ({$days} hari)";
    }

    private function formatIndoDate(?CarbonInterface $date): string
    {
        if (!$date) {
            return '-';
        }

        $day = $date->format('d');
        $month = self::ID_MONTHS[(int) $date->format('n')] ?? $date->format('M');
        $year = $date->format('Y');

        return "{$day} {$month} {$year}";
    }
}
