<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;

use App\Models\TaskWeight;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;
use Illuminate\Http\Request;

class TaskWeightController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $weights = ResponseCache::rememberGlobal(
            ResponseCache::NS_MASTER,
            'task_weights:all',
            120,
            fn () => TaskWeight::all()->toArray(),
        );

        return response()->json($weights);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(TaskWeight $taskWeight)
    {
        //
    }

    public function update(Request $request, $id)
    {
        $taskWeight = TaskWeight::findOrFail($id);
        $validated = $request->validate([
            'weight' => 'required|integer|min:1|max:100',
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $taskWeight->update([
            'weight' => $validated['weight'],
        ]);
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($taskWeight);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(TaskWeight $taskWeight)
    {
        //
    }
}
