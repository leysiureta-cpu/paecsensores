<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpsertRangoAlertaRequest;
use App\Models\Sensor;
use Illuminate\Http\JsonResponse;

class RangoAlertaController extends Controller
{
    public function update(UpsertRangoAlertaRequest $request, Sensor $sensor): JsonResponse
    {
        $rango = $sensor->rangoAlerta()->updateOrCreate(
            [],
            $request->validated(),
        );

        return response()->json([
            'message' => 'Rango de alerta guardado.',
            'data' => [
                'sensor' => [
                    'id' => $sensor->id,
                    'codigo' => $sensor->codigo,
                    'tipo' => $sensor->tipo,
                ],
                'rango_alerta' => [
                    'valor_minimo' => $rango->valor_minimo,
                    'valor_maximo' => $rango->valor_maximo,
                    'margen_advertencia' => $rango->margen_advertencia,
                    'activo' => $rango->activo,
                ],
            ],
        ], $rango->wasRecentlyCreated ? 201 : 200);
    }
}
