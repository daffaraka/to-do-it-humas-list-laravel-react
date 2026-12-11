<?php

namespace Tests\Unit;

use App\Http\Controllers\API\AvicennaWayController;
use App\Http\Controllers\API\TaskController;
use App\Models\Task;
use Illuminate\Support\Collection;
use ReflectionMethod;
use Tests\TestCase;

class AssessmentPayloadModeTest extends TestCase
{
    public function test_compact_role_groups_for_assessment_keeps_only_favorite_logs_and_required_fields(): void
    {
        $controller = app(AvicennaWayController::class);
        $method = new ReflectionMethod(AvicennaWayController::class, 'compactRoleGroupsForAssessment');
        $method->setAccessible(true);

        $roleGroups = [
            [
                'id' => 'role-1',
                'name' => 'Staff',
                'categories' => [
                    'Integritas' => ['entries' => 3, 'people' => 1, 'favorite_points' => 1, 'analyzed' => 2],
                ],
                'members' => [
                    [
                        'id' => 'user-1',
                        'name' => 'Budi Santoso',
                        'role' => ['id' => 'role-1', 'name' => 'Staff'],
                        'department' => ['id' => 'dept-1', 'name' => 'Humas'],
                        'categories' => [
                            'Integritas' => [
                                'entries' => 3,
                                'favorite_points' => 1,
                                'analyzed' => 2,
                                'latest_date' => '2026-12-10',
                                'dates' => ['2026-12-08', '2026-12-09', '2026-12-10'],
                                'missing_dates' => ['2026-12-07'],
                                'logs' => [
                                    ['date' => '2026-12-08', 'behavior' => 'Log biasa 1', 'favorite' => false],
                                    ['date' => '2026-12-09', 'behavior' => 'Log favorit', 'favorite' => true],
                                    ['date' => '2026-12-10', 'behavior' => 'Log biasa 2', 'favorite' => false],
                                ],
                            ],
                        ],
                    ],
                    [
                        'id' => 'user-2',
                        'name' => 'Siti Aminah',
                        'role' => ['id' => 'role-1', 'name' => 'Staff'],
                        'department' => ['id' => 'dept-1', 'name' => 'Humas'],
                        'categories' => [],
                    ],
                ],
            ],
        ];

        $compacted = $method->invoke($controller, $roleGroups);

        $this->assertCount(1, $compacted);
        $this->assertArrayNotHasKey('categories', $compacted[0]);
        $this->assertArrayNotHasKey('id', $compacted[0]);
        $this->assertCount(2, $compacted[0]['members']);

        $member = $compacted[0]['members'][0];
        $this->assertSame('user-1', $member['id']);
        $this->assertSame('Budi Santoso', $member['name']);
        $this->assertArrayNotHasKey('role', $member);

        $stats = $member['categories']['Integritas'];
        $this->assertSame(3, $stats['entries']);
        $this->assertSame(1, $stats['favorite_points']);
        $this->assertSame(3, $stats['logged_count']);
        $this->assertSame(['2026-12-07'], $stats['missing_dates']);
        $this->assertCount(1, $stats['logs']);
        $this->assertSame('Log favorit', $stats['logs'][0]['behavior']);
        $this->assertArrayNotHasKey('dates', $stats);
        $this->assertArrayNotHasKey('analyzed', $stats);
        $this->assertArrayNotHasKey('latest_date', $stats);

        $singleMember = $method->invoke($controller, $roleGroups, 'user-2');
        $this->assertCount(1, $singleMember);
        $this->assertCount(1, $singleMember[0]['members']);
        $this->assertSame('user-2', $singleMember[0]['members'][0]['id']);
    }

    public function test_accumulate_category_rows_filters_by_month_and_collects_available_months(): void
    {
        $controller = app(AvicennaWayController::class);
        $method = new ReflectionMethod(AvicennaWayController::class, 'accumulateCategoryRows');
        $method->setAccessible(true);

        $columns = [
            'Nama',
            'Tanggal',
            'Perilaku yang sudah dilakukan (Kemarin)',
            'Perilaku Favorit (Beri simbol bintang pada salah satu nama)',
            'AI Avicenna Way',
        ];
        $rows = [
            ['Budi', '2026-11-28', 'Perilaku November', '1', ''],
            ['Budi', '2026-12-05', 'Perilaku Desember', '1', ''],
            ['Budi', '2026-12-06', 'Perilaku Desember 2', '', ''],
        ];

        $people = [];
        $availableMonths = [];
        $method->invokeArgs($controller, [
            &$people,
            'Integritas',
            $columns,
            $rows,
            new Collection(),
            '2026-12',
            &$availableMonths,
        ]);

        $this->assertSame(['2026-11' => true, '2026-12' => true], $availableMonths);
        $stats = $people['external:budi']['categories']['Integritas'];
        $this->assertSame(2, $stats['entries']);
        $this->assertSame(1, $stats['favorite_points']);
        $this->assertCount(2, $stats['logs']);
    }

    public function test_task_assessment_serialization_keeps_required_fields_and_strips_unused_or_null_fields(): void
    {
        $controller = app(TaskController::class);
        $method = new ReflectionMethod(TaskController::class, 'serializeAssessmentTasks');
        $method->setAccessible(true);

        $recurringTask = new Task([
            'id' => 'task-1',
            'title' => 'Laporan Mingguan',
            'pic_id' => 'user-1',
            'board_id' => 'board-1',
            'recurrence' => 'weekly',
            'request_date' => '2026-12-01',
            'due_date' => '2026-12-15',
            'end_date' => null,
            'recurrence_statuses' => null,
            'column_id' => 'progress',
            'priority' => 'medium',
        ]);

        $plainTask = new Task([
            'id' => 'task-2',
            'title' => 'Tugas Harian',
            'pic_id' => 'user-2',
            'board_id' => 'board-1',
            'recurrence' => null,
            'request_date' => null,
            'due_date' => null,
            'end_date' => null,
            'recurrence_statuses' => null,
            'column_id' => 'done',
            'priority' => 'low',
        ]);

        $result = $method->invoke($controller, new Collection([$recurringTask, $plainTask]), [
            'task-1' => ['user-3', 'user-4'],
        ]);

        $this->assertCount(2, $result);

        $first = $result[0];
        $this->assertSame('task-1', $first['id']);
        $this->assertSame('Laporan Mingguan', $first['title']);
        $this->assertSame('user-1', $first['pic_id']);
        $this->assertSame('board-1', $first['board_id']);
        $this->assertSame(3, $first['recurrence_count']);
        $this->assertSame(['user-3', 'user-4'], $first['collaborator_ids']);
        $this->assertArrayNotHasKey('done_recurrence_count', $first);
        $this->assertArrayNotHasKey('request_date', $first);
        $this->assertArrayNotHasKey('recurrence', $first);
        $this->assertArrayNotHasKey('end_date', $first);
        $this->assertArrayNotHasKey('recurrence_statuses', $first);
        $this->assertArrayNotHasKey('board', $first);
        $this->assertArrayNotHasKey('collaborators', $first);

        $second = $result[1];
        $this->assertSame(1, $second['recurrence_count']);
        $this->assertArrayNotHasKey('collaborator_ids', $second);
        $this->assertArrayNotHasKey('due_date', $second);
        $this->assertArrayNotHasKey('recurrence', $second);
    }
}
