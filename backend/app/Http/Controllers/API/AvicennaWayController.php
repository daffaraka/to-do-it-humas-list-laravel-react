<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\AvicennaWaySheet;
use App\Models\Department;
use App\Models\User;
use App\Support\DepartmentVisibility;
use App\Support\ResponseCache;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AvicennaWayController extends Controller
{
    public const CATEGORIES = ['Integritas', 'Profesional', 'Adaptif', 'Dedikatif', 'Sinergi'];

    private const RUBRICS = [
        'Integritas' => 'Makna: Sikap konsisten antara nilai-nilai, ucapan, dan tindakan yang dilandasi kejujuran, etika, tanggung jawab serta komitmen untuk melakukan dengan benar. Perilaku utama: bertindak jujur, bertanggung jawab, dan amanah. Fokus: dapat dipercaya dalam menyusun dan menyampaikan laporan secara benar, akurat, tepat waktu, serta teguh menjaga kerahasiaan data Yayasan dan Sekolah.',
        'Profesional' => 'Makna: Sikap dan perilaku yang menunjukkan kompetensi terbaik, etos kerja tinggi, tanggung jawab, etika kerja serta komitmen terhadap mutu dan standar kerja. Perilaku utama: etos kerja tinggi, terus belajar dan mengembangkan diri, mengambil keputusan berbasis data dan analisis, disiplin, bertanggung jawab, dan menunjukkan sikap kerja prima. Fokus: masuk tepat waktu, proaktif meningkatkan kompetensi, berbagi praktik baik, serta konsisten melakukan perencanaan, pelaksanaan, evaluasi, dan refleksi sesuai standar.',
        'Adaptif' => 'Makna: Kemauan dan kemampuan menyesuaikan diri melalui sikap terbuka, proses belajar, dan inovasi untuk merespons perubahan secara positif. Perilaku utama: terbuka terhadap perubahan, ide, dan cara baru; berpikir kritis, kreatif, dan inovatif. Fokus: beradaptasi dengan sistem, tata cara kerja, teknologi, dan kebijakan organisasi serta melakukan inovasi untuk memperbaiki tata cara kerja.',
        'Sinergi' => 'Makna: Kemampuan berkolaborasi secara efektif dan harmonis dengan berbagai pihak untuk mencapai tujuan bersama. Perilaku utama: berkomunikasi terbuka, santun, fokus pada solusi, dan proaktif menjalin kolaborasi lintas. Fokus: aktif dalam kegiatan organisasi dan komunitas belajar serta berkomunikasi dan berkolaborasi antar unit, departemen, dan bidang kerja.',
        'Dedikatif' => 'Makna: Menjalankan tugas dengan penuh komitmen, totalitas, dan tangguh untuk memberikan kontribusi dan pengabdian terbaik demi kemajuan peserta didik serta lembaga. Perilaku utama: menjalankan tugas semaksimal mungkin, tangguh mencapai tujuan organisasi, dan peduli terhadap lingkungan kerja, sekolah, serta sekitarnya. Fokus: totalitas berkontribusi, mendahulukan komitmen waktu untuk organisasi, dan menunjukkan kepedulian terhadap lingkungan.',
    ];

    private function defaults(string $category): array
    {
        return [
            'category' => $category,
            'columns' => [
                'Nama',
                'Tanggal',
                'Perilaku yang sudah dilakukan (Kemarin)',
                '7 Habits',
                'Irisan Nilai Avicenna Way Lainnya',
                'Fasilitator',
                'Perilaku Favorit (Beri simbol bintang pada salah satu nama)',
                'AI Avicenna Way',
            ],
            'rows' => [['', '', '', '', '', '', '', '']],
        ];
    }

    private function normalizeDateKey(mixed $value): ?string
    {
        if (!is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $trimmed, $matches)) {
            if (checkdate((int) $matches[2], (int) $matches[3], (int) $matches[1])) {
                return $trimmed;
            }
            return null;
        }

        try {
            return Carbon::parse($trimmed)->format('Y-m-d');
        } catch (\Throwable $exception) {
            return null;
        }
    }

    private function sortRowsByDateDescending(array $columns, array $rows): array
    {
        $dateIndex = array_search('Tanggal', $columns, true);
        if ($dateIndex === false) {
            $dateIndex = 1;
        }

        $indexed = [];
        foreach (array_values($rows) as $index => $row) {
            $normalizedRow = is_array($row) ? array_values($row) : [];
            $dateKey = $this->normalizeDateKey($normalizedRow[$dateIndex] ?? null);
            $indexed[] = [
                'index' => $index,
                'dateKey' => $dateKey,
                'row' => $normalizedRow,
            ];
        }

        usort($indexed, function (array $a, array $b): int {
            if ($a['dateKey'] === null && $b['dateKey'] === null) {
                return $a['index'] <=> $b['index'];
            }
            if ($a['dateKey'] === null) {
                return 1;
            }
            if ($b['dateKey'] === null) {
                return -1;
            }
            if ($a['dateKey'] !== $b['dateKey']) {
                return $b['dateKey'] <=> $a['dateKey'];
            }

            return $a['index'] <=> $b['index'];
        });

        return array_map(static fn (array $item): array => $item['row'], $indexed);
    }

    private function normalizeRowCells(array $row): array
    {
        return array_map(
            static fn (mixed $cell): string => $cell === null ? '' : (string) $cell,
            array_values($row),
        );
    }

    private function isRowEmpty(array $row): bool
    {
        foreach ($row as $cell) {
            if (trim((string) $cell) !== '') {
                return false;
            }
        }

        return true;
    }

    /**
     * Deduplicate collaborative sheet rows within a single category.
     *
     * @return array{columns: array<int, string>, rows: array<int, array<int, string>>}
     */
    private function deduplicateCategorySheets(Collection $sources, array $defaultColumns): array
    {
        $source = $sources->first();
        $sourceColumns = $source instanceof AvicennaWaySheet ? $source->columns : null;
        $columns = is_array($sourceColumns) && $sourceColumns !== []
            ? $sourceColumns
            : $defaultColumns;

        $uniqueRows = [];
        $seenRows = [];

        foreach ($sources as $sourceSheet) {
            if (!$sourceSheet instanceof AvicennaWaySheet) {
                continue;
            }

            $sheetRows = is_array($sourceSheet->rows) ? $sourceSheet->rows : [];
            foreach ($sheetRows as $row) {
                if (!is_array($row)) {
                    continue;
                }

                $normalizedRow = $this->normalizeRowCells($row);
                if ($this->isRowEmpty($normalizedRow)) {
                    continue;
                }

                $rowKey = json_encode($normalizedRow);
                if (isset($seenRows[$rowKey])) {
                    continue;
                }

                $seenRows[$rowKey] = true;
                $uniqueRows[] = $normalizedRow;
            }
        }

        return [
            'columns' => $columns,
            'rows' => $uniqueRows,
        ];
    }

    public function index(Request $request)
    {
        $userId = $request->user()->id;
        $departmentId = trim((string) $request->input('department_id', ''));
        $departmentNames = $this->visibleDepartmentUserNames($request, $departmentId);

        $payload = ResponseCache::rememberGlobal(
            ResponseCache::NS_AVICENNA,
            'sheets:all:' . ($departmentId !== '' ? $departmentId : 'all'),
            60,
            function () use ($userId, $departmentNames): array {
                $allSheets = AvicennaWaySheet::query()->get()->groupBy('category');

                // Avicenna Way is a collaborative workbook. The rows are not owned by
                // the account that initially created the sheet, so every user must see
                // the complete, de-duplicated dataset.
                return collect(self::CATEGORIES)->map(function (string $category) use ($allSheets, $userId, $departmentNames) {
                    $defaults = $this->defaults($category);
                    $sources = $allSheets->get($category, collect());
                    $source = $sources->first();

                    $deduplicated = $this->deduplicateCategorySheets($sources, $defaults['columns']);
                    $columns = $deduplicated['columns'];
                    $rows = $deduplicated['rows'];
                    if ($departmentNames !== null) {
                        $nameIndex = array_search('Nama', $columns, true);
                        $nameIndex = $nameIndex === false ? 0 : $nameIndex;
                        $rows = array_values(array_filter(
                            $rows,
                            fn (array $row): bool => in_array(
                                $this->normalizePersonName($row[$nameIndex] ?? ''),
                                $departmentNames,
                                true,
                            ),
                        ));
                    }
                    $rows = $this->sortRowsByDateDescending($columns, $rows ?: $defaults['rows']);

                    if ($source instanceof AvicennaWaySheet) {
                        $source->setAttribute('columns', $columns);
                        $source->setAttribute('rows', $rows);
                        return $source->toArray();
                    }

                    return AvicennaWaySheet::create([
                        'id' => (string) Str::uuid(),
                        'user_id' => $userId,
                        ...$defaults,
                    ])->toArray();
                })->values()->all();
            },
        );

        return response()->json($payload);
    }

    public function departmentSummary(Request $request)
    {
        $departments = DepartmentVisibility::apply(Department::query(), $request->user(), 'id')
            ->orderBy('name')
            ->get(['id', 'name']);
        $summary = $departments->map(function (Department $department) use ($request): array {
            $names = $this->visibleDepartmentUserNames($request, (string) $department->id) ?? [];
            $departmentReport = $this->buildReportData($request->user(), null, false, '', (string) $department->id);
            $categoryTotals = $departmentReport['category_totals'] ?? [];
            $categoryStats = collect(self::CATEGORIES)->mapWithKeys(fn (string $category): array => [
                $category => ['logs' => 0, 'favorites' => 0],
            ])->all();
            foreach (self::CATEGORIES as $category) {
                $stats = $categoryTotals[$category] ?? [];
                $categoryStats[$category]['logs'] = (int) ($stats['entries'] ?? 0);
                $categoryStats[$category]['favorites'] = (int) ($stats['favorite_points'] ?? 0);
            }
            $totalLogs = array_sum(array_column($categoryStats, 'logs'));
            $totalFavorites = array_sum(array_column($categoryStats, 'favorites'));

            $loggedDays = 0;
            $expectedDays = 0;
            foreach ($departmentReport['roles'] ?? [] as $role) {
                foreach ($role['members'] ?? [] as $member) {
                    foreach ($member['categories'] ?? [] as $stats) {
                        $loggedCount = count($stats['dates'] ?? []);
                        $missingCount = count($stats['missing_dates'] ?? []);
                        $loggedDays += $loggedCount;
                        $expectedDays += $loggedCount + $missingCount;
                    }
                }
            }

            return [
                'id' => (string) $department->id,
                'name' => $department->name,
                'total_logs' => $totalLogs,
                'total_favorites' => $totalFavorites,
                'discipline' => $expectedDays > 0 ? min(100, ($loggedDays / $expectedDays) * 100) : 0,
                'category_stats' => $categoryStats,
                'sheet_counts' => collect($categoryStats)->map(
                    fn (array $stats, string $category): array => [
                        'category' => $category,
                        'logs' => $stats['logs'],
                        'favorites' => $stats['favorites'],
                    ],
                )->values()->all(),
            ];
        })->values();

        $summary = $summary->groupBy(
            fn (array $row): string => json_encode($row['sheet_counts'] ?? []),
        )->flatMap(function ($sameComposition): array {
            $canonicalDiscipline = (float) ($sameComposition->first()['discipline'] ?? 0);
            return $sameComposition
                ->map(fn (array $row): array => [...$row, 'discipline' => $canonicalDiscipline])
                ->values()
                ->all();
        })->values();

        return response()->json($summary);
    }

    public function update(Request $request, string $category)
    {
        abort_unless(in_array($category, self::CATEGORIES, true), 404);

        $departmentId = trim((string) $request->input('department_id', ''));
        $departmentNames = $this->visibleDepartmentUserNames($request, $departmentId);
        if ($departmentNames !== null && $departmentNames === []) {
            return response()->json(['message' => 'Departemen tidak memiliki pegawai yang dapat diisi.'], 422);
        }

        $validated = $request->validate([
            'columns' => ['sometimes', 'array', 'min:1'],
            'columns.*' => ['string', 'max:255'],
            'rows' => ['sometimes', 'array'],
            'rows.*' => ['array'],
        ]);

        $defaults = $this->defaults($category);
        $columns = $validated['columns'] ?? $defaults['columns'];
        $cleanedRows = [];
        $seenRows = [];

        foreach ($validated['rows'] ?? $defaults['rows'] as $row) {
            if (!is_array($row)) {
                continue;
            }

            $normalizedRow = $this->normalizeRowCells($row);
            if ($this->isRowEmpty($normalizedRow)) {
                continue;
            }

            $rowKey = json_encode($normalizedRow);
            if (isset($seenRows[$rowKey])) {
                continue;
            }

            $seenRows[$rowKey] = true;
            $cleanedRows[] = $normalizedRow;
        }

        $sheets = AvicennaWaySheet::where('category', $category)->get();
        if ($departmentNames !== null) {
            $existing = $this->deduplicateCategorySheets($sheets, $defaults['columns']);
            $nameIndex = array_search('Nama', $columns, true);
            $nameIndex = $nameIndex === false ? 0 : $nameIndex;
            $cleanedRows = array_merge(
                array_values(array_filter(
                    $existing['rows'],
                    fn (array $row): bool => !in_array(
                        $this->normalizePersonName($row[$nameIndex] ?? ''),
                        $departmentNames,
                        true,
                    ),
                )),
                $cleanedRows,
            );
        }

        $rows = $this->sortRowsByDateDescending($columns, $cleanedRows ?: $defaults['rows']);

        // Keep the workbook collaborative. All accounts read the combined
        // category data, so synchronize the saved snapshot to every existing
        // category sheet; otherwise a deleted row could reappear from another
        // user's older copy on the next refresh.
        if ($sheets->isEmpty()) {
            $sheet = AvicennaWaySheet::create([
                'id' => (string) Str::uuid(),
                'user_id' => $request->user()->id,
                'category' => $category,
                'columns' => $columns,
                'rows' => $rows,
            ]);
        } else {
            $sheets->each(function (AvicennaWaySheet $categorySheet) use ($columns, $rows): void {
                $categorySheet->update([
                    'columns' => $columns,
                    'rows' => $rows,
                ]);
            });
            $sheet = $sheets->first()->fresh();
        }

        ResponseCache::bump(ResponseCache::NS_AVICENNA);

        return response()->json($sheet);
    }

    private function visibleDepartmentUserNames(Request $request, string $departmentId): ?array
    {
        if ($departmentId === '') {
            return null;
        }

        return User::query()
            ->where(function ($query) use ($departmentId): void {
                $query
                    ->where('department_id', $departmentId)
                    ->orWhereHas('viewDepartments', fn ($departmentQuery) =>
                        $departmentQuery->where('departments.id', $departmentId));
            })
            ->pluck('name')
            ->map(fn (string $name): string => $this->normalizePersonName($name))
            ->filter()
            ->values()
            ->all();
    }

    public function report(Request $request)
    {
        $isAssessmentMode = $request->input('mode') === 'assessment';
        $monthInput = trim((string) $request->input('month', ''));
        $month = preg_match('/^\d{4}-\d{2}$/', $monthInput) ? $monthInput : null;
        $memberId = $isAssessmentMode ? trim((string) $request->input('member_id', '')) : '';

        return response()->json($this->buildReportData($request->user(), $month, $isAssessmentMode, $memberId));
    }

    public function buildReportData(
        User $user,
        ?string $month = null,
        bool $isAssessmentMode = false,
        string $memberId = '',
        string $departmentId = '',
    ): array {
        $monthCacheSegment = $month ?? 'all';
        $memberCacheSegment = $memberId !== '' ? ":member:{$memberId}" : '';
        $departmentCacheSegment = $departmentId !== '' ? ":department:{$departmentId}" : '';
        $cacheKey = ($isAssessmentMode ? "report:assessment:{$monthCacheSegment}" : "report:{$monthCacheSegment}") . $memberCacheSegment . $departmentCacheSegment;

        return ResponseCache::rememberForVisibility(
            ResponseCache::NS_AVICENNA,
            $user,
            $cacheKey,
            60,
            function () use ($user, $isAssessmentMode, $month, $memberId, $departmentId): array {
                $visibleUsersQuery = User::query()->with(['role:id,name', 'department:id,name', 'viewDepartments:id,name']);
                if ($departmentId !== '') {
                    $visibleUsersQuery->where(function ($query) use ($departmentId): void {
                        $query->where('department_id', $departmentId)
                            ->orWhereHas('viewDepartments', fn ($departmentQuery) =>
                                $departmentQuery->where('departments.id', $departmentId));
                    });
                } else {
                    $visibleUsersQuery = DepartmentVisibility::apply($visibleUsersQuery, $user);
                }
                $visibleUsers = $visibleUsersQuery->orderBy('name')->get();

                $userByName = $visibleUsers->keyBy(fn (User $visibleUser) => $this->normalizePersonName($visibleUser->name));
                $sheetsByCategory = AvicennaWaySheet::query()
                    ->select(['id', 'category', 'columns', 'rows'])
                    ->whereIn('user_id', $visibleUsers->pluck('id'))
                    ->get()
                    ->groupBy('category');

                $people = [];
                $availableMonths = [];
                foreach (self::CATEGORIES as $category) {
                    $sources = $sheetsByCategory->get($category, collect());
                    if ($sources->isEmpty()) {
                        continue;
                    }

                    $deduplicated = $this->deduplicateCategorySheets($sources, $this->defaults($category)['columns']);
                    $this->accumulateCategoryRows(
                        $people,
                        $category,
                        $deduplicated['columns'],
                        $deduplicated['rows'],
                        $userByName,
                        $month,
                        $availableMonths,
                    );
                }

                // Include team members from the role directory even when they have no entries yet.
                foreach ($visibleUsers as $person) {
                    if (!isset($people[$person->id])) {
                        $people[$person->id] = $this->createEmptyPersonRecord($person->id, $person->name, $person);
                    }
                }

                $categoryTotals = $this->buildCategoryTotals($people);
                $this->populateMissingDates($people, $categoryTotals);
                $roleGroups = $this->buildRoleGroups($people);
                $sortedMonths = array_keys($availableMonths);
                rsort($sortedMonths);

                if ($isAssessmentMode) {
                    return [
                        'categories' => self::CATEGORIES,
                        'month' => $month ?? 'all',
                        'available_months' => $sortedMonths,
                        'roles' => $this->compactRoleGroupsForAssessment($roleGroups, $memberId),
                    ];
                }

                return [
                    'categories' => self::CATEGORIES,
                    'month' => $month ?? 'all',
                    'available_months' => $sortedMonths,
                    'category_totals' => $categoryTotals,
                    'roles' => $roleGroups,
                ];
            },
        );
    }

    private function compactRoleGroupsForAssessment(array $roleGroups, string $memberId = ''): array
    {
        $groups = [];
        foreach ($roleGroups as $roleGroup) {
            $members = [];
            foreach ($roleGroup['members'] ?? [] as $member) {
                if ($memberId !== '' && ($member['id'] ?? '') !== $memberId) {
                    continue;
                }

                $categories = [];
                foreach ($member['categories'] ?? [] as $category => $stats) {
                    $categories[$category] = [
                        'entries' => (int) ($stats['entries'] ?? 0),
                        'favorite_points' => (int) ($stats['favorite_points'] ?? 0),
                        'logged_count' => count($stats['dates'] ?? []),
                        'missing_dates' => $stats['missing_dates'] ?? [],
                        'logs' => array_values(array_filter(
                            $stats['logs'] ?? [],
                            static fn (array $log): bool => (bool) ($log['favorite'] ?? false),
                        )),
                    ];
                }

                $members[] = [
                    'id' => $member['id'],
                    'name' => $member['name'],
                    'department' => $member['department'] ?? null,
                    'categories' => $categories,
                ];
            }

            if ($members !== []) {
                $groups[] = [
                    'members' => $members,
                ];
            }
        }

        return $groups;
    }

    private function accumulateCategoryRows(
        array &$people,
        string $category,
        array $columns,
        array $rows,
        Collection $userByName,
        ?string $month = null,
        array &$availableMonths = [],
    ): void {
        $indices = $this->resolveColumnIndices($columns);

        foreach ($rows as $row) {
            $personName = trim((string) ($row[$indices['name']] ?? ''));
            if ($personName === '') {
                continue;
            }

            $behavior = $indices['behavior'] === false
                ? ''
                : trim((string) ($row[$indices['behavior']] ?? ''));
            if ($behavior === '') {
                continue;
            }

            $date = trim((string) ($row[$indices['date']] ?? ''));
            $normalizedDate = $this->normalizeDateKey($date);
            if ($normalizedDate !== null) {
                $availableMonths[substr($normalizedDate, 0, 7)] = true;
            }
            if ($month !== null && ($normalizedDate === null || substr($normalizedDate, 0, 7) !== $month)) {
                continue;
            }

            $person = $userByName->get($this->normalizePersonName($personName));
            $personId = optional($person)->id ?: 'external:' . $this->normalizePersonName($personName);
            if (!isset($people[$personId])) {
                $people[$personId] = $this->createEmptyPersonRecord(
                    $personId,
                    optional($person)->name ?: $personName,
                    $person,
                );
            }

            $entry = &$people[$personId]['categories'][$category];
            $entry['entries']++;

            $isFavorite = $indices['favorite'] !== false && (string) ($row[$indices['favorite']] ?? '') === '1';
            $hasAnalysis = $indices['ai'] !== false && trim((string) ($row[$indices['ai']] ?? '')) !== '';
            if ($isFavorite) {
                $entry['favorite_points']++;
            }
            if ($hasAnalysis) {
                $entry['analyzed']++;
            }

            $entry['logs'][] = [
                'date' => $normalizedDate ?: $date,
                'behavior' => $behavior,
                'favorite' => $isFavorite,
            ];

            if ($normalizedDate !== null && (!$entry['latest_date'] || $normalizedDate > $entry['latest_date'])) {
                $entry['latest_date'] = $normalizedDate;
            }
            if ($normalizedDate !== null && !in_array($normalizedDate, $entry['dates'], true)) {
                $entry['dates'][] = $normalizedDate;
            }
            unset($entry);
        }
    }

    private function resolveColumnIndices(array $columns): array
    {
        $nameIndex = array_search('Nama', $columns, true);
        $dateIndex = array_search('Tanggal', $columns, true);

        return [
            'name' => $nameIndex === false ? 0 : $nameIndex,
            'date' => $dateIndex === false ? 1 : $dateIndex,
            'behavior' => array_search('Perilaku yang sudah dilakukan (Kemarin)', $columns, true),
            'favorite' => array_search('Perilaku Favorit (Beri simbol bintang pada salah satu nama)', $columns, true),
            'ai' => array_search('AI Avicenna Way', $columns, true),
        ];
    }

    private function createEmptyPersonRecord(string $id, string $name, ?User $person): array
    {
        return [
            'id' => $id,
            'name' => $name,
            'role' => [
                'id' => optional(optional($person)->role)->id,
                'name' => optional(optional($person)->role)->name ?: 'Belum dipetakan',
            ],
            'department' => [
                'id' => optional(optional($person)->department)->id,
                'name' => optional(optional($person)->department)->name,
            ],
            'categories' => collect(self::CATEGORIES)->mapWithKeys(fn (string $category) => [
                $category => [
                    'entries' => 0,
                    'favorite_points' => 0,
                    'analyzed' => 0,
                    'latest_date' => null,
                    'dates' => [],
                    'missing_dates' => [],
                    'logs' => [],
                ],
            ])->all(),
        ];
    }

    private function buildCategoryTotals(array $people): array
    {
        $categoryTotals = collect(self::CATEGORIES)->mapWithKeys(fn (string $category) => [
            $category => [
                'entries' => 0,
                'people' => 0,
                'favorite_points' => 0,
                'analyzed' => 0,
                'dates' => [],
            ],
        ])->all();

        foreach ($people as $person) {
            foreach (self::CATEGORIES as $category) {
                $entry = $person['categories'][$category];
                $categoryTotals[$category]['entries'] += $entry['entries'];
                $categoryTotals[$category]['favorite_points'] += $entry['favorite_points'];
                $categoryTotals[$category]['analyzed'] += $entry['analyzed'];
                $categoryTotals[$category]['dates'] = array_values(
                    array_unique(array_merge($categoryTotals[$category]['dates'], $entry['dates'])),
                );
                if ($entry['entries'] > 0) {
                    $categoryTotals[$category]['people']++;
                }
            }
        }

        return $categoryTotals;
    }

    private function populateMissingDates(array &$people, array $categoryTotals): void
    {
        $holidays = array_fill_keys([
            '2026-01-01', '2026-01-16', '2026-02-16', '2026-02-17', '2026-03-18', '2026-03-19', '2026-03-20',
            '2026-03-21', '2026-03-22', '2026-03-23', '2026-03-24', '2026-04-03', '2026-04-05', '2026-05-01',
            '2026-05-14', '2026-05-15', '2026-05-27', '2026-05-28', '2026-05-31', '2026-06-01', '2026-06-16',
            '2026-08-17', '2026-08-25', '2026-12-24', '2026-12-25',
        ], true);

        foreach ($people as &$person) {
            foreach (self::CATEGORIES as $category) {
                $rangeDates = $categoryTotals[$category]['dates'];
                if (!$rangeDates) {
                    continue;
                }
                sort($rangeDates);
                try {
                    $start = Carbon::createFromFormat('Y-m-d', $rangeDates[0]);
                    $end = Carbon::createFromFormat('Y-m-d', $rangeDates[count($rangeDates) - 1]);
                } catch (\Throwable $exception) {
                    continue;
                }
                if ($start->gt($end) || $start->diffInDays($end) > 3660) {
                    continue;
                }
                $loggedDates = array_fill_keys($person['categories'][$category]['dates'], true);
                $missingDates = [];
                for ($cursor = $start->copy(); $cursor->lte($end); $cursor->addDay()) {
                    $iso = $cursor->format('Y-m-d');
                    if ($cursor->isWeekday() && !isset($holidays[$iso]) && !isset($loggedDates[$iso])) {
                        $missingDates[] = $iso;
                    }
                }
                $person['categories'][$category]['missing_dates'] = $missingDates;
            }
        }
        unset($person);
    }

    private function buildRoleGroups(array $people): array
    {
        return collect($people)
            ->groupBy(fn (array $person) => $person['role']['id'] ?: 'unassigned')
            ->map(function ($members, $roleId) {
                $first = $members->first();
                $categories = collect(self::CATEGORIES)->mapWithKeys(function (string $category) use ($members) {
                    return [$category => [
                        'entries' => $members->sum(fn (array $member) => $member['categories'][$category]['entries']),
                        'people' => $members->filter(fn (array $member) => $member['categories'][$category]['entries'] > 0)->count(),
                        'favorite_points' => $members->sum(fn (array $member) => $member['categories'][$category]['favorite_points']),
                        'analyzed' => $members->sum(fn (array $member) => $member['categories'][$category]['analyzed']),
                    ]];
                })->all();

                return [
                    'id' => $roleId,
                    'name' => $first['role']['name'] ?: 'Belum dipetakan',
                    'members' => $members->values()->all(),
                    'categories' => $categories,
                ];
            })
            ->sortBy('name')
            ->values()
            ->all();
    }

    private function normalizePersonName(?string $name): string
    {
        return Str::of((string) $name)->lower()->squish()->toString();
    }

    public function analyze(Request $request, string $category)
    {
        abort_unless(in_array($category, self::CATEGORIES, true), 404);

        $validated = $request->validate([
            'row' => ['required', 'array'],
            'active_category' => ['nullable', 'string'],
        ]);

        $apiKey = config('services.gemini.key');
        if (!$apiKey) {
            return response()->json(['message' => 'GEMINI_API_KEY belum dikonfigurasi di backend.'], 503);
        }

        $rowText = collect($validated['row'])
            ->except([7])
            ->filter(fn ($value) => is_string($value) && trim($value) !== '')
            ->values()
            ->implode(' | ');

        if (trim($rowText) === '') {
            return response()->json(['message' => 'Isi perilaku terlebih dahulu sebelum dianalisis.'], 422);
        }

        $rubricText = collect(self::RUBRICS)
            ->map(fn ($rubric, $name) => "{$name}: {$rubric}")
            ->implode("\n");

        $prompt = "Analisis perilaku pegawai berdasarkan rumusan Nilai Avicenna Way berikut. Sheet aktif: {$category}.\n\n{$rubricText}\n\nData satu baris: {$rowText}\n\nBerikan JSON valid saja dengan struktur: {\"primary_category\": string, \"scores\": {\"Integritas\": number, \"Profesional\": number, \"Adaptif\": number, \"Dedikatif\": number, \"Sinergi\": number}, \"status\": \"Sesuai\"|\"Perlu ditinjau\", \"explanation\": string, \"suggestion\": string}. Persentase 0-100 harus mencerminkan kecocokan perilaku terhadap masing-masing rumusan. Jika kategori utama berbeda dari sheet aktif, jelaskan perbedaannya.";

        try {
            $response = Http::acceptJson()
                ->connectTimeout(10)
                ->timeout(45)
                ->retry([500, 1000, 2000, 4000], 0, fn ($exception) => $exception instanceof ConnectionException, false)
                ->post('https://generativelanguage.googleapis.com/v1beta/models/' . config('services.gemini.model') . ':generateContent?key=' . urlencode($apiKey), [
                    'systemInstruction' => [
                        'parts' => [[
                            'text' => 'Anda adalah evaluator nilai Avicenna Way. Gunakan hanya rumusan yang diberikan dan jangan mengarang fakta. Jawab JSON valid saja tanpa markdown.',
                        ]],
                    ],
                    'contents' => [[
                        'role' => 'user',
                        'parts' => [['text' => $prompt]],
                    ]],
                    'generationConfig' => [
                        'temperature' => 0.2,
                        'responseMimeType' => 'application/json',
                    ],
                ]);

            if ($response->failed()) {
                $status = $response->status();
                $providerMessage = data_get($response->json(), 'error.message');
                if ($status === 429) {
                    return response()->json(['message' => 'Kredit API Gemini habis atau batas pemakaian tercapai. Periksa kuota dan konfigurasi Gemini lalu coba lagi.'], 429);
                }
                return response()->json(['message' => $providerMessage ?: 'Layanan AI tidak dapat memproses analisis saat ini.'], 502);
            }

            $content = data_get($response->json(), 'candidates.0.content.parts.0.text');
            $analysis = json_decode($content, true);
            if (!is_array($analysis)) {
                return response()->json(['message' => 'Format jawaban AI tidak valid.'], 502);
            }

            return response()->json($analysis);
        } catch (ConnectionException $exception) {
            report($exception);
            return response()->json(['message' => 'Server tidak dapat terhubung ke layanan AI Gemini. Periksa koneksi internet, firewall, atau proxy server.'], 503);
        } catch (\Throwable $exception) {
            report($exception);
            return response()->json(['message' => 'Analisis AI gagal diproses.'], 502);
        }
    }
}
