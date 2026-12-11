<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Medicion;
use App\Models\RangoAlerta;
use App\Models\Sensor;
use Illuminate\Http\JsonResponse;

class AlertaController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $sensores = Sensor::query()
            ->where('activo', true)
            ->with(['unidad', 'ultimaMedicion', 'rangoAlerta'])
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $sensores->map(fn (Sensor $sensor): array => [
                'sensor' => [
                    'id' => $sensor->id,
                    'codigo' => $sensor->codigo,
                    'nombre' => $sensor->nombre,
                    'tipo' => $sensor->tipo,
                    'unidad' => [
                        'nombre' => $sensor->unidad->nombre,
                        'simbolo' => $sensor->unidad->simbolo,
                    ],
                ],
                'medicion' => $sensor->ultimaMedicion === null ? null : [
                    'valor' => $sensor->ultimaMedicion->valor,
                    'fecha_medicion' => $sensor->ultimaMedicion->fecha_medicion->toIso8601String(),
                    'es_prueba' => $sensor->ultimaMedicion->es_prueba,
                ],
                'rango_alerta' => $sensor->rangoAlerta === null ? null : [
                    'valor_minimo' => $sensor->rangoAlerta->valor_minimo,
                    'valor_maximo' => $sensor->rangoAlerta->valor_maximo,
                    'margen_advertencia' => $sensor->rangoAlerta->margen_advertencia,
                    'activo' => $sensor->rangoAlerta->activo,
                ],
                'estado' => $this->estado(
                    $sensor->ultimaMedicion,
                    $sensor->rangoAlerta,
                ),
            ])->values(),
        ]);
    }

    private function estado(?Medicion $medicion, ?RangoAlerta $rango): string
    {
        if (
            $rango === null
            || $rango->valor_minimo === null
            || $rango->valor_maximo === null
        ) {
            return 'rangos_pendientes';
        }

        if (! $rango->activo) {
            return 'rango_inactivo';
        }

        if ($medicion === null) {
            return 'sin_lectura';
        }

        if ($medicion->es_prueba) {
            return 'medicion_de_prueba';
        }

        $valor = (float) $medicion->valor;
        $minimo = (float) $rango->valor_minimo;
        $maximo = (float) $rango->valor_maximo;

        if ($valor < $minimo || $valor > $maximo) {
            return 'fuera_de_rango';
        }

        $margen = (float) $rango->margen_advertencia;

        if (
            $rango->margen_advertencia !== null
            && $margen > 0
            && ($valor - $minimo <= $margen || $maximo - $valor <= $margen)
        ) {
            return 'cercana_al_limite';
        }

        return 'normal';
    }
}
