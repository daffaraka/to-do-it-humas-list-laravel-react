<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Services\AssessmentService;
use App\Support\ResponseCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssessmentController extends Controller
{
    public function __construct(
        private readonly AssessmentService $service,
    ) {}

    public function departments(Request $request): JsonResponse
    {
        $user = $request->user();
        $isAdmin = $this->service->canEdit($user) ? 'admin' : 'viewer';

        $payload = ResponseCache::rememberForVisibility(
            ResponseCache::NS_WORKSPACE,
            $user,
            "assessment:departments:v2:{$isAdmin}",
            60,
            fn (): array => $this->service->getDepartments($user),
        );

        return response()->json($payload);
    }

    public function individuals(Request $request): JsonResponse
    {
        $user = $request->user();
        $month = $this->parseMonth($request->input('month'));
        $isAdmin = $this->service->canEdit($user) ? 'admin' : 'viewer';
        $monthKey = $month ?? 'all';

        $payload = ResponseCache::rememberForVisibility(
            ResponseCache::NS_WORKSPACE,
            $user,
            "assessment:individuals:v4:{$monthKey}:{$isAdmin}",
            60,
            fn (): array => $this->service->getIndividuals($user, $month),
        );

        return response()->json($payload);
    }

    public function reports(Request $request): JsonResponse
    {
        $user = $request->user();
        $month = $this->parseMonth($request->input('month'));
        $isAdmin = $this->service->canEdit($user) ? 'admin' : 'viewer';
        $monthKey = $month ?? 'all';

        $payload = ResponseCache::rememberForVisibility(
            ResponseCache::NS_WORKSPACE,
            $user,
            "assessment:reports:{$monthKey}:{$isAdmin}",
            60,
            fn (): array => $this->service->getReports($user, $month),
        );

        return response()->json($payload);
    }

    public function reportDetails(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'scope' => ['required', 'in:department,individual'],
            'target_id' => ['required', 'string'],
            'month' => ['nullable', 'string'],
        ]);

        $user = $request->user();
        $scope = $validated['scope'];
        $targetId = $validated['target_id'];
        $month = $this->parseMonth($validated['month'] ?? null);
        $isAdmin = $this->service->canEdit($user) ? 'admin' : 'viewer';
        $cacheSuffix = 'assessment:details:' . md5("{$scope}:{$targetId}:" . ($month ?? 'all') . ":{$isAdmin}");

        $payload = ResponseCache::rememberForVisibility(
            ResponseCache::NS_WORKSPACE,
            $user,
            $cacheSuffix,
            60,
            fn (): array => $this->service->getReportDetails($user, $scope, $targetId, $month),
        );

        return response()->json($payload);
    }

    public function updateWeights(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'wig' => ['required', 'integer', 'min:0', 'max:100'],
            'program' => ['required', 'integer', 'min:0', 'max:100'],
            'punctuality' => ['required', 'integer', 'min:0', 'max:100'],
            'accuracy' => ['required', 'integer', 'min:0', 'max:100'],
            'avicenna' => ['required', 'integer', 'min:0', 'max:100'],
        ]);

        $weights = $this->service->updateWeights($request->user(), $validated);
        ResponseCache::bump(ResponseCache::NS_WORKSPACE);

        return response()->json($weights);
    }

    public function updateBoardAccuracy(Request $request, string $boardId): JsonResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'stars' => ['required', 'integer', 'min:1', 'max:5'],
        ]);

        $result = $this->service->updateBoardAccuracy($request->user(), $boardId, (int) $validated['stars']);
        ResponseCache::bump(ResponseCache::NS_WORKSPACE);

        return response()->json($result);
    }

    public function updateNote(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'scope' => ['required', 'in:department,individual'],
            'target_id' => ['required', 'string'],
            'note' => ['nullable', 'string'],
        ]);

        $result = $this->service->updateNote(
            $request->user(),
            $validated['scope'],
            $validated['target_id'],
            $validated['note'] ?? '',
        );
        ResponseCache::bump(ResponseCache::NS_WORKSPACE);

        return response()->json($result);
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless(
            $this->service->canEdit($request->user()),
            403,
            'Hanya admin yang dapat mengubah data penilaian.',
        );
    }

    private function parseMonth(?string $monthInput): ?string
    {
        $trimmed = trim((string) ($monthInput ?? ''));
        return preg_match('/^\d{4}-\d{2}$/', $trimmed) ? $trimmed : null;
    }
}
