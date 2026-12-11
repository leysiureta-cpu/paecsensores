<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ConsultaMedicionesRequest;
use App\Models\Medicion;
use App\Models\Sensor;
use Illuminate\Http\JsonResponse;

class EstadisticaController extends Controller
{
    public function __invoke(ConsultaMedicionesRequest $request): JsonResponse
    {
        $estadisticas = $request->aplicarFiltros(Medicion::query())
            ->selectRaw(
                'sensor_id, COUNT(*) as total, MIN(valor) as minimo, MAX(valor) as maximo, AVG(valor) as promedio',
            )
            ->groupBy('sensor_id')
            ->get()
            ->keyBy('sensor_id');

        $sensores = Sensor::query()
            ->with('unidad')
            ->orderBy('id')
            ->when(
                $request->validated('tipo'),
                fn ($query, string $tipo) => $query->where('tipo', $tipo),
            )
            ->get();

        $data = $sensores
            ->map(function (Sensor $sensor) use ($estadisticas): array {
                $estadistica = $estadisticas->get($sensor->id);

                return [
                    'sensor' => [
                        'codigo' => $sensor->codigo,
                        'nombre' => $sensor->nombre,
                        'tipo' => $sensor->tipo,
                        'unidad' => $sensor->unidad->simbolo,
                    ],
                    'total' => (int) ($estadistica->total ?? 0),
                    'minimo' => $estadistica?->minimo,
                    'maximo' => $estadistica?->maximo,
                    'promedio' => $estadistica?->promedio,
                ];
            });

        return response()->json(['data' => $data]);
    }
}
