<?php

namespace App\Support;

use App\Models\User;
use Closure;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

/**
 * Driver-agnostic response cache using versioned namespace keys so invalidation
 * works across database, file, and Redis stores without Cache::tags().
 */
class ResponseCache
{
    public const NS_WORKSPACE = 'workspace';
    public const NS_AVICENNA = 'avicenna';
    public const NS_MASTER = 'master';

    public static function version(string $namespace): string
    {
        $key = "rc:v:{$namespace}";
        $version = Cache::get($key);
        if (is_string($version) && $version !== '') {
            return $version;
        }

        $initial = (string) Str::uuid();
        Cache::forever($key, $initial);
        return $initial;
    }

    public static function bump(string ...$namespaces): void
    {
        foreach (array_unique($namespaces) as $namespace) {
            Cache::forever("rc:v:{$namespace}", (string) Str::uuid());
        }
    }

    public static function visibilityScopeHash(User $user): string
    {
        $ids = DepartmentVisibility::ids($user);
        if ($ids === null) {
            return 'all';
        }

        sort($ids);
        return md5(implode(',', $ids));
    }

    public static function rememberForVisibility(
        string $namespace,
        User $user,
        string $suffix,
        int $ttlSeconds,
        Closure $resolver,
    ): mixed {
        $version = self::version($namespace);
        $scope = self::visibilityScopeHash($user);
        $key = "rc:{$namespace}:{$version}:vis:{$scope}:{$suffix}";

        return Cache::remember($key, $ttlSeconds, $resolver);
    }

    public static function rememberForUser(
        string $namespace,
        User $user,
        string $suffix,
        int $ttlSeconds,
        Closure $resolver,
    ): mixed {
        $version = self::version($namespace);
        $key = "rc:{$namespace}:{$version}:user:{$user->id}:{$suffix}";

        return Cache::remember($key, $ttlSeconds, $resolver);
    }

    public static function rememberGlobal(
        string $namespace,
        string $suffix,
        int $ttlSeconds,
        Closure $resolver,
    ): mixed {
        $version = self::version($namespace);
        $key = "rc:{$namespace}:{$version}:global:{$suffix}";

        return Cache::remember($key, $ttlSeconds, $resolver);
    }
}
