<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Kpi;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use App\Support\DepartmentVisibility;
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

        $date = $request->target_date ? Carbon::parse($request->target_date)->toFormattedDateString() : null;
        $kpi = Kpi::create([
            'title' => $request->title,
            'description' => $request->description,
            'target_date' => $date,
            'department_id' => $request->filled('department_id') ? $request->department_id : $user->department_id,
            'user_id' => $user->id,
            'bobot_kpi' => $request->has('bobot_kpi') ? $request->bobot_kpi : 100,
        ]);
        return response()->json($kpi, 201);
    }

    public function show($id)
    {
        return response()->json(Kpi::with(['boards.tasks', 'boards.user'])->findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $model = Kpi::findOrFail($id);

        $data = [];
        if ($request->has('title')) $data['title'] = $request->title;
        if ($request->has('description')) $data['description'] = $request->description;

        if ($request->has('target_date')) $data['target_date'] = $request->target_date;
        if ($request->has('targetDate')) $data['target_date'] = $request->targetDate;

        if ($request->has('department_id')) $data['department_id'] = $request->department_id;
        if ($request->has('departmentId')) $data['department_id'] = $request->departmentId;

        if ($request->has('bobot_kpi')) $data['bobot_kpi'] = $request->bobot_kpi;

        $model->update($data);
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
