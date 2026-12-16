<?php

namespace Tests\Unit;

use App\Models\Board;
use App\Models\Task;
use Illuminate\Database\Eloquent\Collection;
use Tests\TestCase;

class BoardAchievementTest extends TestCase
{
    public function test_achievement_is_rounded_percentage_independent_of_bobot_board(): void
    {
        $board = new Board(['bobot_board' => 50]);
        $tasks = new Collection([
            new Task(['priority' => 'high', 'column_id' => 'done']),
            new Task(['priority' => 'low', 'column_id' => 'done']),
            new Task(['priority' => 'low', 'column_id' => 'done']),
        ]);
        $board->setRelation('tasks', $tasks);

        $this->assertEquals(50.0, $board->score);
        $this->assertSame(100, $board->achievement);
    }

    public function test_achievement_rounds_to_nearest_integer_and_works_when_bobot_is_zero(): void
    {
        $board = new Board(['bobot_board' => 0]);
        $tasks = new Collection([
            new Task(['priority' => 'high', 'column_id' => 'done']),   // 5 / 5
            new Task(['priority' => 'medium', 'column_id' => 'new']),  // 0 / 3
            new Task(['priority' => 'low', 'column_id' => 'done']),    // 1 / 1
        ]);
        // completed = 6, max = 9 -> 66.666...% -> 67%
        $board->setRelation('tasks', $tasks);

        $this->assertEquals(0.0, $board->score);
        $this->assertSame(67, $board->achievement);
    }

    public function test_achievement_returns_zero_when_tasks_not_loaded_or_empty(): void
    {
        $unloaded = new Board(['bobot_board' => 50]);
        $this->assertSame(0, $unloaded->score);
        $this->assertSame(0, $unloaded->achievement);

        $empty = new Board(['bobot_board' => 50]);
        $empty->setRelation('tasks', new Collection());
        $this->assertSame(0, $empty->score);
        $this->assertSame(0, $empty->achievement);
    }
}
