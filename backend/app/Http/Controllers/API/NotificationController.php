<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $notifications = Notification::query()
            ->where('user_id', $request->user()->id)
            ->latest()
            ->limit(50)
            ->get();

        return response()->json($notifications);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'user_id' => 'sometimes|uuid|exists:users,id',
            'title' => 'required|string|max:255',
            'message' => 'required|string',
            'link' => 'nullable|string|max:255',
        ]);
        $data['user_id'] = $data['user_id'] ?? $request->user()->id;

        return response()->json(Notification::create($data), 201);
    }

    public function show(Request $request, $id)
    {
        $notification = Notification::where('user_id', $request->user()->id)->findOrFail($id);
        return response()->json($notification);
    }

    public function update(Request $request, $id)
    {
        $model = Notification::where('user_id', $request->user()->id)->findOrFail($id);
        $model->update($request->only(['read', 'title', 'message', 'link']));
        return response()->json($model);
    }

    public function markRead(Request $request, string $id)
    {
        $userId = $request->user()->id;
        if ($id === 'all') {
            Notification::where('user_id', $userId)->where('read', false)->update(['read' => true]);
            return response()->json(['status' => 'success']);
        }

        $notification = Notification::where('user_id', $userId)->findOrFail($id);
        $notification->update(['read' => true]);

        return response()->json($notification);
    }

    public function destroy(Request $request, $id)
    {
        Notification::where('user_id', $request->user()->id)->where('id', $id)->delete();
        return response()->json(['message' => 'Deleted']);
    }
}
