<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->trustProxies(at: '*');
        $middleware->api(prepend: [
            \App\Http\Middleware\CamelCaseJsonResponse::class,
            \App\Http\Middleware\HandleNgrokCors::class,
        ]);
        $middleware->redirectGuestsTo(fn (Request $request) => null);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // API clients must receive JSON errors instead of being redirected to
        // the web login route, which is not part of this SPA backend.
        $exceptions->shouldRenderJsonWhen(fn (Request $request, \Throwable $exception) =>
            $request->is('api/*') || $request->expectsJson()
        );
    })->create();
