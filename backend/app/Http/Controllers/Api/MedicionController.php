<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\SensorConfigurationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\ConsultaMedicionesRequest;
use App\Http\Requests\StoreMedicionesRequest;
use App\Http\Resources\MedicionResource;
use App\Models\Medicion;
use App\Models\Sensor;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class MedicionController extends Controller
{
    public function store(StoreMedicionesRequest $request): JsonResponse
    {
        $datos = $request->validated();
        $fechaMedicion = now();
        $esPrueba = $request->attributes->get('paec_measurement_source') === 'test';

        try {
            $mediciones = DB::transaction(function () use ($datos, $fechaMedicion, $esPrueba): Collection {
                $sensores = Sensor::query()
                    ->whereIn('tipo', Sensor::TIPOS)
                    ->where('activo', true)
                    ->lockForUpdate()
                    ->get()
                    ->groupBy('tipo');

                $tiposIncompletos = collect(Sensor::TIPOS)
                    ->filter(fn (string $tipo): bool => $sensores->get($tipo, collect())->count() !== 1)
                    ->values()
                    ->all();

                if ($tiposIncompletos !== []) {
                    throw new SensorConfigurationException($tiposIncompletos);
                }

                $mediciones = new Collection;

                foreach (Sensor::TIPOS as $tipo) {
                    $mediciones->push(Medicion::create([
                        'sensor_id' => $sensores->get($tipo)->first()->id,
                        'valor' => $datos[$tipo],
                        'fecha_medicion' => $fechaMedicion,
                        'es_prueba' => $esPrueba,
                    ]));
                }

                return $mediciones;
            });
        } catch (SensorConfigurationException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'errors' => ['sensores' => $exception->tipos],
            ], 503);
        }

        $mediciones->load('sensor.unidad');

        return response()->json([
            'message' => 'Mediciones recibidas.',
            'data' => MedicionResource::collection($mediciones)->resolve(),
        ], 201);
    }

    public function ultimaPorSensor(): JsonResponse
    {
        $sensores = Sensor::query()
            ->where('activo', true)
            ->with(['unidad', 'ultimaMedicion.sensor.unidad'])
            ->orderBy('id')
            ->get();

        if ($sensores->every(fn (Sensor $sensor): bool => $sensor->ultimaMedicion === null)) {
            return response()->json([
                'message' => 'Todavía no hay mediciones registradas.',
                'data' => [],
            ]);
        }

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
                'medicion' => $this->serializarMedicion($sensor->ultimaMedicion),
            ]),
        ]);
    }

    public function historialGlobal(ConsultaMedicionesRequest $request)
    {
        $query = $request->aplicarFiltros(
            Medicion::query()->with('sensor.unidad'),
        );

        return MedicionResource::collection(
            $query->orderByDesc('fecha_medicion')
                ->orderByDesc('id')
                ->paginate(
                    $request->integer('per_page', 100),
                    ['*'],
                    'page',
                    $request->integer('page', 1),
                ),
        );
    }

    public function ultimaDeSensor(Sensor $sensor): JsonResponse
    {
        $medicion = $sensor->ultimaMedicion()->with('sensor.unidad')->first();

        return response()->json([
            'data' => $this->serializarMedicion($medicion),
        ]);
    }

    public function historial(Sensor $sensor, ConsultaMedicionesRequest $request)
    {
        $query = $request->aplicarFiltros(
            Medicion::query()
                ->where('sensor_id', $sensor->id)
                ->with('sensor.unidad'),
            false,
        );

        return MedicionResource::collection(
            $query->orderByDesc('fecha_medicion')
                ->orderByDesc('id')
                ->paginate(
                    $request->integer('per_page', 100),
                    ['*'],
                    'page',
                    $request->integer('page', 1),
                ),
        );
    }

    private function serializarMedicion(?Medicion $medicion): ?array
    {
        return $medicion
            ? (new MedicionResource($medicion))->resolve()
            : null;
    }
}
