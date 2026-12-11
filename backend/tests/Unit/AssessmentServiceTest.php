<?php

namespace Tests\Unit;

use App\Http\Controllers\API\AssessmentController;
use App\Models\Role;
use App\Models\Task;
use App\Models\User;
use App\Services\AssessmentService;
use Illuminate\Http\Request;
use ReflectionMethod;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class AssessmentServiceTest extends TestCase
{
    public function test_penilaian_assesment_config_provides_expected_defaults(): void
    {
        $weights = config('penilaian_assesment.default_weights');

        $this->assertSame([
            'kpi' => 50,
            'punctuality' => 30,
            'accuracy' => 0,
            'avicenna' => 20,
        ], $weights);
        $this->assertSame(5, config('penilaian_assesment.default_accuracy_stars'));
    }

    public function test_occurrence_breakdown_and_final_score_match_formulas(): void
    {
        $service = app(AssessmentService::class);

        $occurrenceMethod = new ReflectionMethod(AssessmentService::class, 'getTaskOccurrenceBreakdown');
        $occurrenceMethod->setAccessible(true);

        $task = new Task([
            'id' => 'task-1',
            'recurrence' => 'weekly',
            'request_date' => '2026-12-01',
            'due_date' => '2026-12-15',
            'recurrence_statuses' => ['done', 'progress'],
            'column_id' => 'done',
            'priority' => 'medium',
        ]);

        $breakdown = $occurrenceMethod->invoke($service, $task);
        $this->assertSame([
            'occurrence_count' => 3,
            'done_occurrences' => 2,
            'progress_occurrences' => 1,
            'new_occurrences' => 0,
        ], $breakdown);

        $finalScoreMethod = new ReflectionMethod(AssessmentService::class, 'computeFinalScore');
        $finalScoreMethod->setAccessible(true);

        $score = $finalScoreMethod->invoke(
            $service,
            80.0,
            100.0,
            60.0,
            50.0,
            ['kpi' => 50, 'punctuality' => 30, 'accuracy' => 10, 'avicenna' => 10],
        );

        $this->assertEqualsWithDelta(81.0, $score, 0.001);
    }

    public function test_non_admin_user_is_forbidden_from_updating_assessment_settings(): void
    {
        $controller = app(AssessmentController::class);

        $staffRole = new Role(['name' => 'Staff']);
        $staffUser = new User(['id' => 'user-1', 'name' => 'Staff User']);
        $staffUser->setRelation('role', $staffRole);

        $request = Request::create('/api/assessment/weights', 'PUT', [
            'kpi' => 40,
            'punctuality' => 30,
            'accuracy' => 10,
            'avicenna' => 20,
        ]);
        $request->setUserResolver(static fn (): User => $staffUser);

        $this->expectException(HttpException::class);

        try {
            $controller->updateWeights($request);
        } catch (HttpException $exception) {
            $this->assertSame(403, $exception->getStatusCode());
            throw $exception;
        }
    }
}
