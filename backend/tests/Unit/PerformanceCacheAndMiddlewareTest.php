<?php

namespace Tests\Unit;

use App\Http\Middleware\CamelCaseJsonResponse;
use App\Models\User;
use App\Support\ResponseCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class PerformanceCacheAndMiddlewareTest extends TestCase
{
    public function test_response_cache_remembers_and_bumps_namespaces(): void
    {
        Cache::flush();

        $calls = 0;
        $resolver = function () use (&$calls): array {
            $calls++;
            return ['count' => $calls];
        };

        $first = ResponseCache::rememberGlobal(ResponseCache::NS_MASTER, 'test:list', 60, $resolver);
        $second = ResponseCache::rememberGlobal(ResponseCache::NS_MASTER, 'test:list', 60, $resolver);

        $this->assertSame(['count' => 1], $first);
        $this->assertSame(['count' => 1], $second);
        $this->assertSame(1, $calls);

        ResponseCache::bump(ResponseCache::NS_MASTER);

        $afterBump = ResponseCache::rememberGlobal(ResponseCache::NS_MASTER, 'test:list', 60, $resolver);
        $this->assertSame(['count' => 2], $afterBump);
        $this->assertSame(2, $calls);
    }

    public function test_response_cache_separates_entries_per_user(): void
    {
        Cache::flush();

        $userA = new User();
        $userA->id = 'user-a';

        $userB = new User();
        $userB->id = 'user-b';

        $resA = ResponseCache::rememberForUser(ResponseCache::NS_WORKSPACE, $userA, 'jobs', 60, fn () => ['owner' => 'a']);
        $resB = ResponseCache::rememberForUser(ResponseCache::NS_WORKSPACE, $userB, 'jobs', 60, fn () => ['owner' => 'b']);

        $this->assertSame(['owner' => 'a'], $resA);
        $this->assertSame(['owner' => 'b'], $resB);
    }

    public function test_camel_case_middleware_converts_string_keys_and_preserves_int_keys(): void
    {
        $middleware = new CamelCaseJsonResponse();

        $request = Request::create(
            '/api/tasks/reorder',
            'POST',
            [],
            [],
            [],
            ['CONTENT_TYPE' => 'application/json'],
            json_encode([
                'columnId' => 'progress',
                'items' => [
                    ['id' => '11111111-1111-1111-1111-111111111111', 'position' => 0],
                ],
            ]),
        );

        $capturedColumnId = null;
        $response = $middleware->handle($request, function (Request $req) use (&$capturedColumnId) {
            $capturedColumnId = $req->input('column_id');
            return new JsonResponse([
                'department_id' => 'dept-1',
                'nested_list' => [
                    0 => ['task_title' => 'Item 0'],
                    1 => ['task_title' => 'Item 1'],
                ],
            ]);
        });

        $this->assertSame('progress', $capturedColumnId);
        $payload = json_decode((string) $response->getContent(), true);
        $this->assertSame([
            'departmentId' => 'dept-1',
            'nestedList' => [
                0 => ['taskTitle' => 'Item 0'],
                1 => ['taskTitle' => 'Item 1'],
            ],
        ], $payload);
    }
}
