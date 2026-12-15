<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Label;
use App\Support\IndonesianValidationMessages;
use App\Support\ResponseCache;
use Illuminate\Http\Request;

class LabelController extends Controller
{
    public function index()
    {
        $labels = ResponseCache::rememberGlobal(
            ResponseCache::NS_MASTER,
            'labels:all',
            120,
            fn () => Label::orderBy('name')->get()->toArray(),
        );

        return response()->json($labels);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'color' => 'required|string|max:255',
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        $data['name'] = trim($data['name']);
        $data['id'] = uniqid('l_'); // Create unique ID for label

        $label = Label::create($data);
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($label, 201);
    }

    public function show($id)
    {
        $label = Label::findOrFail($id);
        return response()->json($label);
    }

    public function update(Request $request, $id)
    {
        $label = Label::findOrFail($id);

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'color' => 'sometimes|required|string|max:255',
        ], IndonesianValidationMessages::messages(), IndonesianValidationMessages::attributes());

        if (isset($data['name'])) {
            $data['name'] = trim($data['name']);
        }

        $label->update($data);
        ResponseCache::bump(ResponseCache::NS_MASTER, ResponseCache::NS_WORKSPACE);

        return response()->json($label);
    }

    public function destroy($id)
    {
        Label::destroy($id);
        return response()->json(['message' => 'Label deleted']);
    }
}
