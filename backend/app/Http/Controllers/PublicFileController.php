<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicFileController extends Controller
{
    public function show(string $path): BinaryFileResponse
    {
        $resolvedPath = $this->resolvePublicFilePath($path);

        return response()->file($resolvedPath);
    }

    private function resolvePublicFilePath(string $path): string
    {
        $normalizedPath = ltrim($path, '/');

        if (
            $normalizedPath === ''
            || str_contains($normalizedPath, '..')
            || str_contains($normalizedPath, "\0")
            || preg_match('/(^|\/)\./', $normalizedPath) === 1
        ) {
            abort(404);
        }

        $disk = Storage::disk('public');

        if (!$disk->exists($normalizedPath)) {
            abort(404);
        }

        $storageRoot = realpath($disk->path(''));
        $resolvedPath = realpath($disk->path($normalizedPath));

        if (
            $storageRoot === false
            || $resolvedPath === false
            || !str_starts_with($resolvedPath, $storageRoot . DIRECTORY_SEPARATOR)
        ) {
            abort(404);
        }

        return $resolvedPath;
    }
}
