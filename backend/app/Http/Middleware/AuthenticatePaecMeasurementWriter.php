<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticatePaecMeasurementWriter
{
    public function handle(Request $request, Closure $next): Response
    {
        $deviceToken = config('services.paec.device_token');
        $testToken = config('services.paec.test_token');
        $testTokenConfigured = is_string($testToken) && $testToken !== '';

        if (
            ! is_string($deviceToken)
            || strlen($deviceToken) < 32
            || (! is_null($testToken) && ! is_string($testToken))
            || ($testTokenConfigured && (
                strlen($testToken) < 32
                || hash_equals($deviceToken, $testToken)
            ))
        ) {
            return response()->json([
                'message' => 'La autenticación para recibir mediciones no está configurada.',
            ], 503);
        }

        $providedToken = $request->bearerToken();

        if (! is_string($providedToken) || $providedToken === '') {
            return response()->json(['message' => 'Se requiere un token de escritura.'], 401);
        }

        if (hash_equals($deviceToken, $providedToken)) {
            $request->attributes->set('paec_measurement_source', 'device');

            return $next($request);
        }

        if ($testTokenConfigured && hash_equals($testToken, $providedToken)) {
            $request->attributes->set('paec_measurement_source', 'test');

            return $next($request);
        }

        return response()->json(['message' => 'Token de escritura no válido.'], 401);
    }
}
