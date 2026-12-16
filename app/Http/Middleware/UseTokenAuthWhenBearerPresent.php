<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * `statefulApi()` membuat request dari origin sendiri diautentikasi lewat sesi cookie lebih dulu,
 * sehingga Bearer token pelanggan diabaikan bila browser juga memegang sesi admin: pembeli yang
 * login sebagai admin di tab lain akan bertindak sebagai admin.
 *
 * Request yang membawa Bearer token adalah request token-only. Origin/Referer dibuang sebelum
 * middleware stateful Sanctum, sehingga sesi tidak dimulai dan cookie tidak pernah dipakai.
 * Ini tidak membuka celah CSRF: autentikasi cookie tidak berlaku sama sekali untuk request tersebut,
 * dan penyerang lintas-situs tidak dapat menyetel header Authorization tanpa lolos CORS preflight.
 */
class UseTokenAuthWhenBearerPresent
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->bearerToken() !== null) {
            $request->headers->remove('Origin');
            $request->headers->remove('Referer');
        }

        return $next($request);
    }
}
