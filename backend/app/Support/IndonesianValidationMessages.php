<?php

namespace App\Support;

final class IndonesianValidationMessages
{
    /**
     * Common Indonesian validation messages for Master Data and project endpoints.
     *
     * @return array<string, string>
     */
    public static function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'string' => ':attribute harus berupa teks.',
            'email' => 'Format :attribute tidak valid.',
            'unique' => ':attribute sudah digunakan.',
            'exists' => ':attribute yang dipilih tidak ditemukan.',
            'numeric' => ':attribute harus berupa angka.',
            'integer' => ':attribute harus berupa bilangan bulat.',
            'date' => 'Format :attribute tidak valid.',
            'after_or_equal' => ':attribute tidak boleh lebih awal dari :date.',
            'in' => 'Pilihan :attribute tidak valid.',
            'array' => 'Format :attribute tidak valid.',
            'uuid' => 'Format :attribute tidak valid.',
            'min.string' => ':attribute minimal :min karakter.',
            'min.numeric' => ':attribute minimal :min.',
            'max.string' => ':attribute maksimal :max karakter.',
            'max.numeric' => ':attribute maksimal :max.',
        ];
    }

    /**
     * Human-readable Indonesian attribute labels.
     *
     * @return array<string, string>
     */
    public static function attributes(): array
    {
        return [
            'name' => 'Nama',
            'email' => 'Email',
            'password' => 'Password',
            'department_id' => 'Departemen',
            'department_ids' => 'Daftar Departemen',
            'role_id' => 'Jabatan (Role)',
            'title' => 'Judul',
            'description' => 'Deskripsi',
            'target_date' => 'Tanggal Target',
            'start_date' => 'Tanggal Mulai',
            'bobot_kpi' => 'Bobot WIG',
            'bobot_board' => 'Bobot Board',
            'kpi_id' => 'WIG / KPI',
            'kategori_program_id' => 'Kategori Program',
            'kondisi_aktual' => 'Kondisi Aktual',
            'target_akhir_tahun' => 'Target Akhir Tahun',
            'output_akhir' => 'Output Akhir',
            'prioritas' => 'Prioritas',
            'color' => 'Warna Label',
            'weight' => 'Bobot',
            'due_date' => 'Target Tanggal',
            'request_date' => 'Tanggal Mulai',
        ];
    }
}
