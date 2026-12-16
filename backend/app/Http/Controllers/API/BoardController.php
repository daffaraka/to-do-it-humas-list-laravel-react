<?php
namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Board;
use App\Models\Kpi;
use App\Support\DepartmentVisibility;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;
use Carbon\Carbon;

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
                    'is_lead_measure',
                    'lead_target',
                    'lead_unit',
                    'lead_period',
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
                $boards->each->append(['score', 'achievement']);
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
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:5000'],
            'description' => ['nullable', 'string', 'max:100000'],
            'kpi_id' => ['nullable', 'exists:kpis,id'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'start_date' => ['nullable', 'date'],
            'target_date' => array_filter([
                'nullable',
                'date',
                $request->filled('start_date') ? 'after_or_equal:start_date' : null,
            ]),
            'kategori_program_id' => ['nullable', 'exists:kategori_program_kerjas,id'],
            'kondisi_aktual' => ['nullable', 'string', 'max:100000'],
            'target_akhir_tahun' => ['nullable', 'string', 'max:100000'],
            'output_akhir' => ['nullable', 'string', 'max:100000'],
            'prioritas' => ['nullable', 'in:low,medium,high'],
            'bobot_board' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'is_lead_measure' => ['nullable', 'boolean'],
            'lead_target' => ['nullable', 'numeric', 'min:0'],
            'lead_unit' => ['nullable', 'string', 'max:100'],
            'lead_period' => ['nullable', 'in:weekly,monthly,period'],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $startDate = !empty($validated['start_date']) ? Carbon::parse($validated['start_date'])->format('Y-m-d') : null;
        $targetDate = !empty($validated['target_date']) ? Carbon::parse($validated['target_date'])->format('Y-m-d') : null;

        $kpiId = $validated['kpi_id'] ?? null;
        $departmentId = $user->department_id;

        if (!$kpiId && !empty($validated['department_id'])) {
            $departmentId = $validated['department_id'];
        }

        $bobotInput = (float) ($validated['bobot_board'] ?? 0);
        if ($kpiId) {
            $kpi = Kpi::find($kpiId);
            if ($kpi) {
                $existingBobot = Board::where('kpi_id', $kpiId)->sum('bobot_board');
                if (($existingBobot + $bobotInput) > $kpi->bobot_kpi) {
                    $errorMessage = 'Total bobot Program Kerja melebihi Sisa Bobot WIG (' . ($kpi->bobot_kpi - $existingBobot) . ').';
                    return response()->json([
                        'message' => $errorMessage,
                        'errors' => ['bobot_board' => [$errorMessage]],
                    ], 422);
                }
            }
        }

        $board = Board::create([
            'title' => trim($validated['title']),
            'description' => isset($validated['description']) ? trim((string) $validated['description']) : null,
            'kpi_id' => $kpiId,
            'is_lead_measure' => (bool) $kpiId,
            'lead_target' => $validated['lead_target'] ?? null,
            'lead_unit' => $validated['lead_unit'] ?? null,
            'lead_period' => $validated['lead_period'] ?? null,
            'user_id' => $user->id,
            'department_id' => $departmentId,
            'start_date' => $startDate,
            'target_date' => $targetDate,
            'kategori_program_id' => $validated['kategori_program_id'] ?? null,
            'kondisi_aktual' => $validated['kondisi_aktual'] ?? null,
            'target_akhir_tahun' => $validated['target_akhir_tahun'] ?? null,
            'output_akhir' => $validated['output_akhir'] ?? null,
            'prioritas' => $validated['prioritas'] ?? null,
            'bobot_board' => $bobotInput,
        ]);

        ResponseCache::bump(ResponseCache::NS_WORKSPACE, ResponseCache::NS_MASTER);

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
        $board->append(['score', 'achievement']);
        return response()->json($board);
    }

    public function update(Request $request, $id) {
        $model = Board::findOrFail($id);
        $effectiveStartDate = $request->has('start_date') ? $request->input('start_date') : $model->start_date;

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:5000'],
            'description' => ['nullable', 'string', 'max:100000'],
            'kpi_id' => ['nullable', 'exists:kpis,id'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'start_date' => ['nullable', 'date'],
            'target_date' => array_filter([
                'nullable',
                'date',
                !empty($effectiveStartDate) ? 'after_or_equal:' . Carbon::parse($effectiveStartDate)->format('Y-m-d') : null,
            ]),
            'kategori_program_id' => ['nullable', 'exists:kategori_program_kerjas,id'],
            'kondisi_aktual' => ['nullable', 'string', 'max:100000'],
            'target_akhir_tahun' => ['nullable', 'string', 'max:100000'],
            'output_akhir' => ['nullable', 'string', 'max:100000'],
            'prioritas' => ['nullable', 'in:low,medium,high'],
            'bobot_board' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'is_lead_measure' => ['nullable', 'boolean'],
            'lead_target' => ['nullable', 'numeric', 'min:0'],
            'lead_unit' => ['nullable', 'string', 'max:100'],
            'lead_period' => ['nullable', 'in:weekly,monthly,period'],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $bobotInput = array_key_exists('bobot_board', $validated)
            ? (float) ($validated['bobot_board'] ?? 0)
            : (float) $model->bobot_board;
        $kpiId = array_key_exists('kpi_id', $validated) ? $validated['kpi_id'] : $model->kpi_id;

        if ($kpiId && (array_key_exists('bobot_board', $validated) || array_key_exists('kpi_id', $validated))) {
            $kpi = Kpi::find($kpiId);
            if ($kpi) {
                $existingBobot = Board::where('kpi_id', $kpiId)->where('id', '!=', $id)->sum('bobot_board');
                if (($existingBobot + $bobotInput) > $kpi->bobot_kpi) {
                    $errorMessage = 'Total bobot Program Kerja melebihi Sisa Bobot WIG (' . ($kpi->bobot_kpi - $existingBobot) . ').';
                    return response()->json([
                        'message' => $errorMessage,
                        'errors' => ['bobot_board' => [$errorMessage]],
                    ], 422);
                }
            }
        }

        $data = [];
        if (array_key_exists('title', $validated)) {
            $data['title'] = trim($validated['title']);
        }
        if (array_key_exists('description', $validated)) {
            $data['description'] = $validated['description'] !== null ? trim((string) $validated['description']) : null;
        }
        if (array_key_exists('kpi_id', $validated)) {
            $data['kpi_id'] = $validated['kpi_id'];
        }
        if (array_key_exists('department_id', $validated) && !$kpiId && !empty($validated['department_id'])) {
            $data['department_id'] = $validated['department_id'];
        }
        if (array_key_exists('start_date', $validated)) {
            $data['start_date'] = !empty($validated['start_date']) ? Carbon::parse($validated['start_date'])->format('Y-m-d') : null;
        }
        if (array_key_exists('target_date', $validated)) {
            $data['target_date'] = !empty($validated['target_date']) ? Carbon::parse($validated['target_date'])->format('Y-m-d') : null;
        }
        if (array_key_exists('kategori_program_id', $validated)) {
            $data['kategori_program_id'] = $validated['kategori_program_id'];
        }
        if (array_key_exists('kondisi_aktual', $validated)) {
            $data['kondisi_aktual'] = $validated['kondisi_aktual'];
        }
        if (array_key_exists('target_akhir_tahun', $validated)) {
            $data['target_akhir_tahun'] = $validated['target_akhir_tahun'];
        }
        if (array_key_exists('output_akhir', $validated)) {
            $data['output_akhir'] = $validated['output_akhir'];
        }
        if (array_key_exists('prioritas', $validated)) {
            $data['prioritas'] = $validated['prioritas'];
        }
        if (array_key_exists('bobot_board', $validated)) {
            $data['bobot_board'] = $bobotInput;
        }
        $data['is_lead_measure'] = (bool) $kpiId;
        foreach (['lead_target', 'lead_unit', 'lead_period'] as $field) {
            if (array_key_exists($field, $validated)) $data[$field] = $validated[$field];
        }

        $model->update($data);
        ResponseCache::bump(ResponseCache::NS_WORKSPACE, ResponseCache::NS_MASTER);

        return response()->json($model);
    }

    public function destroy($id) {
        Board::destroy($id);
        return response()->json(['message' => 'Deleted']);
    }
}
