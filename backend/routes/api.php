<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\TaskController;
use App\Http\Controllers\API\BoardController;
use App\Http\Controllers\API\DepartmentController;
use App\Http\Controllers\API\RoleController;
use App\Http\Controllers\API\ChecklistController;
use App\Http\Controllers\API\TaskLabelController;
use App\Http\Controllers\API\CommentController;
use App\Http\Controllers\API\NotificationController;
use App\Http\Controllers\API\KpiController;
use App\Http\Controllers\API\UserController;
use App\Http\Controllers\API\MeetingController;
use App\Http\Controllers\API\TaskWeightController;
use App\Http\Controllers\API\ExportController;
use App\Http\Controllers\API\AssessmentController;
use App\Http\Controllers\API\AvicennaWayController;
use App\Http\Controllers\API\DashboardController;

Route::middleware('throttle:auth')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
});

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'getMe']);
    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);

    // Timeline Spreadsheet Export Routes
    Route::get('/export/timeline-data', [ExportController::class, 'timelineData']);
    Route::get('/export/users', [ExportController::class, 'availableUsers']);
    Route::get('/users/collaborators', [UserController::class, 'collaborators']);

    Route::get('/tasks/my-jobs', [TaskController::class, 'myJobs']);
    Route::post('/tasks/reorder', [TaskController::class, 'reorder']);
    Route::apiResource('tasks', TaskController::class);
    Route::apiResource('boards', BoardController::class);
    Route::apiResource('departments', DepartmentController::class);
    Route::apiResource('roles', RoleController::class);
    Route::apiResource('checklists', ChecklistController::class);
    Route::apiResource('task-labels', TaskLabelController::class);
    Route::apiResource('comments', CommentController::class);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::apiResource('notifications', NotificationController::class);
    Route::apiResource('kpis', KpiController::class);
    Route::apiResource('kategori-program-kerja', \App\Http\Controllers\API\KategoriProgramKerjaController::class);
    Route::apiResource('meetings', MeetingController::class);
    Route::apiResource('task-weights', TaskWeightController::class);
    Route::apiResource('labels', \App\Http\Controllers\API\LabelController::class);
    Route::get('/avicenna-way', [AvicennaWayController::class, 'index']);
    Route::get('/avicenna-way/department-summary', [AvicennaWayController::class, 'departmentSummary']);
    Route::get('/avicenna-way/report', [AvicennaWayController::class, 'report']);
    Route::put('/avicenna-way/{category}', [AvicennaWayController::class, 'update']);
    Route::post('/avicenna-way/{category}/analyze', [AvicennaWayController::class, 'analyze'])
        ->middleware('throttle:ai');

    Route::prefix('assessment')->group(function () {
        Route::get('/departments', [AssessmentController::class, 'departments']);
        Route::get('/individuals', [AssessmentController::class, 'individuals']);
        Route::get('/reports', [AssessmentController::class, 'reports']);
        Route::get('/report-details', [AssessmentController::class, 'reportDetails']);
        Route::put('/weights', [AssessmentController::class, 'updateWeights']);
        Route::put('/board-accuracy/{boardId}', [AssessmentController::class, 'updateBoardAccuracy']);
        Route::put('/notes', [AssessmentController::class, 'updateNote']);
    });

    // Custom Routes for Frontend compatibility
    Route::apiResource('users', UserController::class);

    Route::get('/tasks/{task}/comments', function ($taskId) {
        return response()->json(
            \App\Models\Comment::with('user')->where('task_id', $taskId)->latest()->get()
        );
    });

    Route::post('/tasks/{task}/comments', function (Request $request, $taskId) {
        $comment = \App\Models\Comment::create([
            'task_id' => $taskId,
            'user_id' => $request->user()->id,
            'text' => $request->text,
        ]);
        return response()->json($comment->load('user'), 201);
    });
});
