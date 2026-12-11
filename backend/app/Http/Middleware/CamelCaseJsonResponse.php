<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Http\JsonResponse;

class CamelCaseJsonResponse
{
    /** @var array<string, string> */
    private static array $snakeCache = [];

    /** @var array<string, string> */
    private static array $camelCache = [];

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // 1. Convert incoming request keys from camelCase to snake_case
        if ($request->isJson()) {
            $jsonData = $request->json()->all();
            if ($jsonData !== []) {
                $request->json()->replace($this->arrayToSnakeCase($jsonData));
            }
        } else {
            $all = $request->all();
            if ($all !== []) {
                $request->merge($this->arrayToSnakeCase($all));
            }
        }

        // 2. Process the request
        $response = $next($request);

        // 3. Convert outgoing response keys from snake_case to camelCase
        if ($response instanceof JsonResponse) {
            $data = $response->getData(true);
            if (is_array($data) && $data !== []) {
                $response->setData($this->arrayToCamelCase($data));
            }
        }

        return $response;
    }

    /**
     * Convert array keys to snake_case.
     */
    private function arrayToSnakeCase(mixed $array): mixed
    {
        if (!is_array($array) || $array === []) {
            return $array;
        }

        $result = [];
        foreach ($array as $key => $value) {
            if (is_int($key)) {
                $result[$key] = is_array($value) ? $this->arrayToSnakeCase($value) : $value;
                continue;
            }

            $snakeKey = self::$snakeCache[$key] ??= strtolower((string) preg_replace('/(?<!^)[A-Z]/', '_$0', (string) $key));
            $result[$snakeKey] = is_array($value) ? $this->arrayToSnakeCase($value) : $value;
        }

        return $result;
    }

    /**
     * Convert array keys to camelCase.
     */
    private function arrayToCamelCase(mixed $array): mixed
    {
        if (!is_array($array) || $array === []) {
            return $array;
        }

        $result = [];
        foreach ($array as $key => $value) {
            if (is_int($key)) {
                $result[$key] = is_array($value) ? $this->arrayToCamelCase($value) : $value;
                continue;
            }

            $camelKey = self::$camelCache[$key] ??= ltrim(lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', (string) $key)))), '_');
            $result[$camelKey] = is_array($value) ? $this->arrayToCamelCase($value) : $value;
        }

        return $result;
    }
}
