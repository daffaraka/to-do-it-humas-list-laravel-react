<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use App\Support\DepartmentVisibility;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;

class DepartmentController extends Controller
{
    public function index(Request $request)
    {
        $departments = ResponseCache::rememberForVisibility(
            ResponseCache::NS_MASTER,
            $request->user(),
            'departments',
            120,
            fn () => DepartmentVisibility::apply(Department::query(), $request->user(), 'id')->get()->toArray(),
        );

        return response()->json($departments);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:departments,name'],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $department = Department::create(['name' => trim($validated['name'])]);
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($department, 201);
    }

    public function show($id)
    {
        return response()->json(Department::findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $model = Department::findOrFail($id);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:departments,name,' . $model->id],
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $model->update(['name' => trim($validated['name'])]);
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($model);
    }

    public function destroy($id)
    {
        try {
            Department::destroy($id);
            return response()->json(['message' => 'Deleted']);
        } catch (QueryException $e) {
            if ($e->getCode() === '23000') {
                return response()->json(['message' => 'Gagal menghapus: Departemen ini sedang digunakan oleh data lain (User/Board/Project/Task).'], 400);
            }
            return response()->json(['message' => 'Gagal menghapus data departemen.'], 500);
        }
    }
}
