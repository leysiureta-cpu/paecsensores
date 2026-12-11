<?php

namespace Database\Seeders;

use App\Models\Sensor;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class MedicionesGraficasDemoSeeder extends Seeder
{
    private const CYCLE_COUNT = 120;

    private const WAVEFORM = [
        -0.8, -0.5, -0.2, 0.2, 0.6, 0.9, 1.0, 1.0,
        1.0, 0.7, 0.3, -0.1, -0.5, -0.8, -0.8, -0.4,
    ];

    public function run(): void
    {
        $result = DB::transaction(function (): array {
            $batchExists = DB::table('mediciones')
                ->where('es_prueba', true)
                ->select('created_at')
                ->groupBy('created_at')
                ->havingRaw('COUNT(*) >= ?', [self::CYCLE_COUNT * count(Sensor::TIPOS)])
                ->exists();

            if ($batchExists) {
                return [
                    'inserted' => 0,
                    'skipped_cycles' => 0,
                    'already_seeded' => true,
                ];
            }

            $sensors = Sensor::query()
                ->whereIn('tipo', Sensor::TIPOS)
                ->where('activo', true)
                ->lockForUpdate()
                ->get()
                ->groupBy('tipo');

            foreach (Sensor::TIPOS as $tipo) {
                if ($sensors->get($tipo, collect())->count() !== 1) {
                    throw new RuntimeException(
                        "Se requiere exactamente un sensor activo para el tipo {$tipo}."
                    );
                }
            }

            $anchor = Carbon::now('UTC')->startOfMinute();
            $cycles = $this->buildCycles($anchor);
            $timestamps = array_map(
                fn (Carbon $timestamp): string => $timestamp->format('Y-m-d H:i:s'),
                $cycles,
            );
            $sensorIds = $sensors->flatten()->pluck('id')->all();
            $existingTimestamps = DB::table('mediciones')
                ->whereIn('sensor_id', $sensorIds)
                ->whereIn('fecha_medicion', $timestamps)
                ->pluck('fecha_medicion')
                ->map(fn (string $timestamp): string => Carbon::parse($timestamp, 'UTC')->format('Y-m-d H:i:s'))
                ->flip();

            $rows = [];
            $skippedCycles = 0;
            $createdAt = Carbon::now('UTC')->format('Y-m-d H:i:s');

            foreach ($cycles as $index => $timestamp) {
                $fechaMedicion = $timestamp->format('Y-m-d H:i:s');

                if ($existingTimestamps->has($fechaMedicion)) {
                    $skippedCycles++;
                    continue;
                }

                $wave = self::WAVEFORM[$index % count(self::WAVEFORM)];
                $values = [
                    'temperatura' => round(25.2 + ($wave * 0.9), 2),
                    'nivel' => round(67 + ($wave * 7), 2),
                    'flujo' => round(2.3 + ($wave * 0.7), 2),
                    'voltaje' => round(5.1 + ($wave * 0.9), 2),
                ];

                foreach (Sensor::TIPOS as $tipo) {
                    $rows[] = [
                        'sensor_id' => $sensors->get($tipo)->first()->id,
                        'valor' => $values[$tipo],
                        'fecha_medicion' => $fechaMedicion,
                        'es_prueba' => true,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ];
                }
            }

            if ($rows !== []) {
                DB::table('mediciones')->insert($rows);
            }

            return [
                'inserted' => count($rows),
                'skipped_cycles' => $skippedCycles,
                'already_seeded' => false,
            ];
        });

        if ($result['already_seeded']) {
            $this->command?->info('Ya existe el lote de demostración; no se insertaron filas.');

            return;
        }

        $this->command?->info(
            "Filas de prueba insertadas: {$result['inserted']}; ciclos omitidos por fecha existente: {$result['skipped_cycles']}."
        );
    }

    /**
     * @return list<Carbon>
     */
    private function buildCycles(Carbon $anchor): array
    {
        $cycles = [];
        $recentStart = $anchor->copy()->subMinutes(30 * 47);

        for ($index = 0; $index < 48; $index++) {
            $cycles[] = $recentStart->copy()->addMinutes(30 * $index);
        }

        $weeklyEnd = $anchor->copy()->subDay();
        $weeklyStart = $weeklyEnd->copy()->subHours(3 * 47);

        for ($index = 0; $index < 48; $index++) {
            $cycles[] = $weeklyStart->copy()->addHours(3 * $index);
        }

        for ($daysAgo = 29; $daysAgo >= 6; $daysAgo--) {
            $cycles[] = $anchor->copy()
                ->subDays($daysAgo)
                ->startOfDay()
                ->addHours(12)
                ->addSeconds(17);
        }

        usort($cycles, fn (Carbon $left, Carbon $right): int => $left->getTimestamp() <=> $right->getTimestamp());

        return $cycles;
    }
}
