<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\KategoriProgramKerja;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;
use Illuminate\Http\Request;

class KategoriProgramKerjaController extends Controller
{
    public function index()
    {
        $items = ResponseCache::rememberGlobal(
            ResponseCache::NS_MASTER,
            'kategori_program_kerja:all',
            120,
            fn () => KategoriProgramKerja::all()->toArray(),
        );

        return response()->json($items);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:kategori_program_kerjas,name'],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $kategori = KategoriProgramKerja::create([
            'name' => trim($validated['name']),
        ]);
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($kategori, 201);
    }

    public function show($id)
    {
        return response()->json(KategoriProgramKerja::findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $kategori = KategoriProgramKerja::findOrFail($id);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:kategori_program_kerjas,name,' . $kategori->id],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $kategori->name = trim($validated['name']);
        $kategori->save();
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($kategori);
    }

    public function destroy($id)
    {
        try {
            KategoriProgramKerja::destroy($id);
            return response()->json(['message' => 'Deleted']);
        } catch (\Illuminate\Database\QueryException $e) {
            return response()->json(['message' => 'Gagal menghapus data Kategori Program Kerja.'], 500);
        }
    }
}
