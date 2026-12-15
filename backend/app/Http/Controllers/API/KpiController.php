<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Kpi;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use App\Support\DepartmentVisibility;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;

class KpiController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $compact = $request->boolean('compact');
        $deptScope = $request->boolean('department_scope');
        $mode = $request->input('mode') === 'assessment' ? 'assessment' : 'full';
        $cacheSuffix = 'kpis:' . ($deptScope ? 'dept' : 'std') . ':' . ($compact ? 'compact' : 'full') . ':' . $mode;

        $payload = ResponseCache::rememberForVisibility(
            ResponseCache::NS_WORKSPACE,
            $user,
            $cacheSuffix,
            60,
            function () use ($user, $compact, $deptScope, $mode): array {
                $query = $mode === 'assessment'
                    ? Kpi::with(['department:id,name'])->select(['id', 'title', 'department_id'])
                    : ($compact
                        ? Kpi::with(['department:id,name'])->select(['id', 'title', 'description', 'department_id', 'user_id', 'target_date', 'bobot_kpi', 'created_at', 'updated_at'])
                        : Kpi::with(['boards.tasks.collaborators.department', 'boards.user:id,name', 'department:id,name']));

                $query = $deptScope
                    ? DepartmentVisibility::applyDepartmentAssessment($query, $user)
                    : DepartmentVisibility::apply($query, $user);

                return $query->get()->toArray();
            }
        );

        return response()->json($payload);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:5000'],
            'description' => ['nullable', 'string', 'max:100000'],
            'target_date' => ['required', 'date'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'bobot_kpi' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $kpi = Kpi::create([
            'title' => trim($validated['title']),
            'description' => isset($validated['description']) ? trim((string) $validated['description']) : null,
            'target_date' => Carbon::parse($validated['target_date'])->format('Y-m-d'),
            'department_id' => !empty($validated['department_id']) ? $validated['department_id'] : $user->department_id,
            'user_id' => $user->id,
            'bobot_kpi' => $validated['bobot_kpi'] ?? 100,
        ]);

        ResponseCache::bump(ResponseCache::NS_WORKSPACE, ResponseCache::NS_MASTER);

        return response()->json($kpi, 201);
    }

    public function show($id)
    {
        return response()->json(Kpi::with(['boards.tasks', 'boards.user'])->findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $model = Kpi::findOrFail($id);
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:5000'],
            'description' => ['nullable', 'string', 'max:100000'],
            'target_date' => ['sometimes', 'required', 'date'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'bobot_kpi' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $data = [];
        if (array_key_exists('title', $validated)) {
            $data['title'] = trim($validated['title']);
        }
        if (array_key_exists('description', $validated)) {
            $data['description'] = $validated['description'] !== null ? trim((string) $validated['description']) : null;
        }
        if (array_key_exists('target_date', $validated)) {
            $data['target_date'] = Carbon::parse($validated['target_date'])->format('Y-m-d');
        }
        if (array_key_exists('department_id', $validated) && !empty($validated['department_id'])) {
            $data['department_id'] = $validated['department_id'];
        }
        if (array_key_exists('bobot_kpi', $validated)) {
            $data['bobot_kpi'] = $validated['bobot_kpi'] ?? 0;
        }

        $model->update($data);
        ResponseCache::bump(ResponseCache::NS_WORKSPACE, ResponseCache::NS_MASTER);

        return response()->json($model);
    }

    public function destroy($id)
    {
        try {
            Kpi::destroy($id);
            return response()->json(['message' => 'Deleted']);
        } catch (QueryException $e) {
            if ($e->getCode() === '23000') {
                return response()->json(['message' => 'Gagal menghapus: Main Project ini masih terkait dengan data lain.'], 400);
            }
            return response()->json(['message' => 'Gagal menghapus data Main Project.'], 500);
        }
    }
}
