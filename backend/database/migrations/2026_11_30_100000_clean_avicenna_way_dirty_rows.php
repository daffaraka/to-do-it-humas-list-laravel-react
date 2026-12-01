<?php

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $sheets = DB::table('avicenna_way_sheets')->get();
        if ($sheets->isEmpty()) {
            return;
        }

        $sheetsByCategory = $sheets->groupBy('category');

        foreach ($sheetsByCategory as $category => $categorySheets) {
            $firstColumns = json_decode((string) $categorySheets->first()->columns, true);
            $columns = is_array($firstColumns) && $firstColumns !== []
                ? $firstColumns
                : [
                    'Nama',
                    'Tanggal',
                    'Perilaku yang sudah dilakukan (Kemarin)',
                    '7 Habits',
                    'Irisan Nilai Avicenna Way Lainnya',
                    'Fasilitator',
                    'Perilaku Favorit (Beri simbol bintang pada salah satu nama)',
                    'AI Avicenna Way',
                ];

            $nameIndex = array_search('Nama', $columns, true);
            $dateIndex = array_search('Tanggal', $columns, true);
            $behaviorIndex = array_search('Perilaku yang sudah dilakukan (Kemarin)', $columns, true);
            $nameIndex = $nameIndex === false ? 0 : $nameIndex;
            $dateIndex = $dateIndex === false ? 1 : $dateIndex;
            $behaviorIndex = $behaviorIndex === false ? 2 : $behaviorIndex;

            $cleanedRows = [];
            $seenRows = [];

            foreach ($categorySheets as $sheet) {
                $rows = json_decode((string) $sheet->rows, true);
                if (!is_array($rows)) {
                    continue;
                }

                foreach ($rows as $row) {
                    if (!is_array($row)) {
                        continue;
                    }

                    $normalizedRow = array_map(
                        static fn (mixed $cell): string => $cell === null ? '' : (string) $cell,
                        array_values($row),
                    );

                    // Fix known typo years in Profesional logs
                    if ($category === 'Profesional' && isset($normalizedRow[$dateIndex])) {
                        $dateVal = trim($normalizedRow[$dateIndex]);
                        if ($dateVal === '0202-10-20') {
                            $normalizedRow[$dateIndex] = '2026-10-20';
                        } elseif ($dateVal === '2025-10-13') {
                            $normalizedRow[$dateIndex] = '2026-10-13';
                        }
                    }

                    $personName = trim($normalizedRow[$nameIndex] ?? '');
                    $behavior = trim($normalizedRow[$behaviorIndex] ?? '');

                    // Skip completely empty rows, dummy test rows, and empty-behavior placeholders
                    if ($personName === '' || strtolower($personName) === 'qweqr' || $behavior === '') {
                        continue;
                    }

                    $rowKey = json_encode($normalizedRow);
                    if (isset($seenRows[$rowKey])) {
                        continue;
                    }

                    $seenRows[$rowKey] = true;
                    $cleanedRows[] = $normalizedRow;
                }
            }

            if ($cleanedRows === []) {
                $finalRows = [array_fill(0, count($columns), '')];
            } else {
                $finalRows = $this->sortRowsByDateDescending($dateIndex, $cleanedRows);
            }

            $encodedRows = json_encode($finalRows, JSON_UNESCAPED_UNICODE);
            $now = now();

            foreach ($categorySheets as $sheet) {
                DB::table('avicenna_way_sheets')
                    ->where('id', $sheet->id)
                    ->update([
                        'rows' => $encodedRows,
                        'updated_at' => $now,
                    ]);
            }
        }
    }

    public function down(): void
    {
        // Data cleanup migration is intentionally irreversible.
    }

    private function sortRowsByDateDescending(int $dateIndex, array $rows): array
    {
        $indexed = [];
        foreach (array_values($rows) as $index => $row) {
            $dateVal = trim((string) ($row[$dateIndex] ?? ''));
            $dateKey = null;
            if ($dateVal !== '') {
                try {
                    $dateKey = Carbon::parse($dateVal)->format('Y-m-d');
                } catch (\Throwable) {
                    $dateKey = null;
                }
            }

            $indexed[] = [
                'index' => $index,
                'dateKey' => $dateKey,
                'row' => $row,
            ];
        }

        usort($indexed, static function (array $a, array $b): int {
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
};
