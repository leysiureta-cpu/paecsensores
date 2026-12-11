<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ConsultaMedicionesRequest;
use App\Models\Medicion;
use App\Models\Sensor;
use Illuminate\Http\JsonResponse;

class GraficaController extends Controller
{
    public function index(ConsultaMedicionesRequest $request): JsonResponse
    {
        return $this->consultar($request, $request->validated('tipo'));
    }

    public function porTipo(string $tipo, ConsultaMedicionesRequest $request): JsonResponse
    {
        return $this->consultar($request, $tipo);
    }

    private function consultar(ConsultaMedicionesRequest $request, ?string $tipo): JsonResponse
    {
        $sensor = $tipo === null
            ? null
            : Sensor::query()
                ->with('unidad')
                ->where('activo', true)
                ->where('tipo', $tipo)
                ->first();

        $query = Medicion::query()
            ->with('sensor.unidad')
            ->whereHas('sensor', fn ($sensorQuery) => $sensorQuery->where('activo', true));

        if ($tipo !== null) {
            $query->whereHas('sensor', fn ($sensorQuery) => $sensorQuery->where('tipo', $tipo));
        }

        $mediciones = $request->aplicarFiltros($query)
            ->orderByDesc('fecha_medicion')
            ->orderByDesc('id')
            ->limit($request->integer('per_page', 200))
            ->get()
            ->sortBy(['fecha_medicion', 'id'])
            ->values()
            ->map(fn (Medicion $medicion): array => [
                'tipo' => $medicion->sensor->tipo,
                'fecha_medicion' => $medicion->fecha_medicion->toIso8601String(),
                'fecha' => $medicion->fecha_medicion->toDateString(),
                'hora' => $medicion->fecha_medicion->format('H:i:s'),
                'sensor' => $medicion->sensor->nombre,
                'unidad' => $medicion->sensor->unidad->simbolo,
                'valor' => $medicion->valor,
                'es_prueba' => $medicion->es_prueba,
            ]);

        return response()->json([
            'tipo' => $tipo,
            'sensor' => $sensor === null ? null : [
                'nombre' => $sensor->nombre,
                'unidad' => $sensor->unidad->simbolo,
            ],
            'data' => $mediciones,
        ]);
    }
}
