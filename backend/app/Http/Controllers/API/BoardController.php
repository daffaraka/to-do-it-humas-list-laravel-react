<?php
namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Board;
use App\Models\Kpi;
use App\Support\DepartmentVisibility;
use App\Support\ResponseCache;

class BoardController extends Controller
{
    public function index(Request $request) {
        $user = $request->user();
        $scope = $request->boolean('department_scope') ? 'dept' : 'std';
        $mode = $request->input('mode') === 'assessment' ? 'assessment' : 'full';
        $ownedOnly = $request->boolean('owned_only');
        $isAdmin = strtolower((string) $user->role?->name) === 'admin';

        $resolver = function () use ($request, $user, $ownedOnly, $isAdmin, $mode): array {
            $isAssessment = $mode === 'assessment';
            $query = $isAssessment
                ? Board::with([
                    'department:id,name',
                    'kpi:id,title',
                ])->select([
                    'id',
                    'title',
                    'kpi_id',
                    'department_id',
                    'start_date',
                    'bobot_board',
                ])
                : Board::with([
                    'tasks.collaborators.department',
                    'user:id,name',
                    'department:id,name',
                    'kategoriProgram:id,name',
                    'kpi:id,title,bobot_kpi',
                ]);

            if ($ownedOnly && !$isAdmin) {
                $query->where(function ($boardQuery) use ($user) {
                    $boardQuery->where('user_id', $user->id)
                        ->orWhereHas('tasks', function ($taskQuery) use ($user) {
                            $taskQuery->where('pic_id', $user->id)
                                ->orWhereHas('collaborators', fn ($collab) => $collab->where('users.id', $user->id));
                        });
                });
            } elseif ($request->boolean('department_scope')) {
                $visibleDepartmentIds = DepartmentVisibility::ids($user);
                if ($visibleDepartmentIds !== null) {
                    $kpiIds = Kpi::query()->whereIn('department_id', $visibleDepartmentIds)->pluck('id')->all();
                    $query->where(function ($boardQuery) use ($visibleDepartmentIds, $kpiIds) {
                        $boardQuery->whereIn('department_id', $visibleDepartmentIds);
                        if ($kpiIds !== []) {
                            $boardQuery->orWhereIn('kpi_id', $kpiIds);
                        }
                    });
                }
            } else {
                $query = DepartmentVisibility::apply($query, $user);
            }

            $boards = $query->get();
            if (!$isAssessment) {
                $boards->each->append('score');
            }
            return $boards->toArray();
        };

        $payload = ($ownedOnly && !$isAdmin)
            ? ResponseCache::rememberForUser(ResponseCache::NS_WORKSPACE, $user, "boards:owned:{$scope}:{$mode}", 60, $resolver)
            : ResponseCache::rememberForVisibility(ResponseCache::NS_WORKSPACE, $user, "boards:{$scope}:{$mode}", 60, $resolver);

        return response()->json($payload);
    }

    public function store(Request $request) {
        $user = $request->user();
        
        $startDate = $request->start_date ? \Carbon\Carbon::parse($request->start_date)->toFormattedDateString() : null;
        $targetDate = $request->target_date ? \Carbon\Carbon::parse($request->target_date)->toFormattedDateString() : null;

        $kpiId = $request->kpi_id ?? $request->kpiId;
        $departmentId = $user->department_id;

        if (!$kpiId && ($request->has('department_id') || $request->has('departmentId'))) {
            $departmentId = $request->department_id ?? $request->departmentId;
        }

        $bobotInput = $request->has('bobot_board') ? $request->bobot_board : 0;
        if ($kpiId) {
            $kpi = \App\Models\Kpi::find($kpiId);
            if ($kpi) {
                $existingBobot = \App\Models\Board::where('kpi_id', $kpiId)->sum('bobot_board');
                if (($existingBobot + $bobotInput) > $kpi->bobot_kpi) {
                    return response()->json([
                        'message' => 'Total bobot Program Kerja melebihi Sisa Bobot WIG (' . ($kpi->bobot_kpi - $existingBobot) . ').'
                    ], 422);
                }
            }
        }

        $board = Board::create([
            'title' => $request->title,
            'description' => $request->description,
            'kpi_id' => $kpiId,
            'user_id' => $user->id,
            'department_id' => $departmentId,
            'start_date' => $startDate,
            'target_date' => $targetDate,
            'kategori_program_id' => $request->kategori_program_id ?? $request->kategoriProgramId,
            'kondisi_aktual' => $request->kondisi_aktual,
            'target_akhir_tahun' => $request->target_akhir_tahun,
            'output_akhir' => $request->output_akhir,
            'prioritas' => $request->prioritas,
            'bobot_board' => $bobotInput,
        ]);
        return response()->json($board, 201);
    }

    public function show($id) {
        $user = request()->user();
        $query = Board::with(['tasks.collaborators.department', 'user', 'department', 'kategoriProgram', 'kpi']);
        $visibleDepartmentIds = DepartmentVisibility::ids($user);
        if ($visibleDepartmentIds !== null) {
            $query->where(function ($boardQuery) use ($visibleDepartmentIds, $user) {
                $boardQuery->whereIn('department_id', $visibleDepartmentIds)
                    ->orWhere('user_id', $user->id)
                    ->orWhereHas('tasks', function ($taskQuery) use ($user) {
                        $taskQuery->where('pic_id', $user->id)
                            ->orWhereHas('collaborators', fn ($collab) => $collab->where('users.id', $user->id));
                    });
            });
        }
        $board = $query->findOrFail($id);
        $board->append('score');
        return response()->json($board);
    }

    public function update(Request $request, $id) {
        $model = Board::findOrFail($id);
        
        $data = [];
        
        $bobotInput = $request->has('bobot_board') ? $request->bobot_board : $model->bobot_board;
        $kpiId = $request->kpi_id ?? $request->kpiId ?? $model->kpi_id;
        
        if ($kpiId && $request->has('bobot_board')) {
            $kpi = \App\Models\Kpi::find($kpiId);
            if ($kpi) {
                $existingBobot = \App\Models\Board::where('kpi_id', $kpiId)->where('id', '!=', $id)->sum('bobot_board');
                if (($existingBobot + $bobotInput) > $kpi->bobot_kpi) {
                    return response()->json([
                        'message' => 'Total bobot Program Kerja melebihi Sisa Bobot WIG (' . ($kpi->bobot_kpi - $existingBobot) . ').'
                    ], 422);
                }
            }
        }

        if ($request->has('title')) $data['title'] = $request->title;
        if ($request->has('description')) $data['description'] = $request->description;
        if ($request->has('kpi_id')) $data['kpi_id'] = $request->kpi_id;
        if ($request->has('kpiId')) $data['kpi_id'] = $request->kpiId; // Support both just in case
        
        if ($request->has('start_date')) $data['start_date'] = $request->start_date;
        if ($request->has('startDate')) $data['start_date'] = $request->startDate;
        
        if ($request->has('target_date')) $data['target_date'] = $request->target_date;
        if ($request->has('targetDate')) $data['target_date'] = $request->targetDate;
        
        if ($request->has('kategori_program_id')) $data['kategori_program_id'] = $request->kategori_program_id;
        if ($request->has('kategoriProgramId')) $data['kategori_program_id'] = $request->kategoriProgramId;

        if ($request->has('kondisi_aktual')) $data['kondisi_aktual'] = $request->kondisi_aktual;
        if ($request->has('target_akhir_tahun')) $data['target_akhir_tahun'] = $request->target_akhir_tahun;
        if ($request->has('output_akhir')) $data['output_akhir'] = $request->output_akhir;
        if ($request->has('prioritas')) $data['prioritas'] = $request->prioritas;
        if ($request->has('bobot_board')) $data['bobot_board'] = $request->bobot_board;

        $model->update($data);
        return response()->json($model);
    }

    public function destroy($id) {
        Board::destroy($id);
        return response()->json(['message' => 'Deleted']);
    }
}
