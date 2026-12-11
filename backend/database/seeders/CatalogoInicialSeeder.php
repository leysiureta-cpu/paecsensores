<?php

namespace Database\Seeders;

use App\Models\Sensor;
use App\Models\Unidad;
use Illuminate\Database\Seeder;

class CatalogoInicialSeeder extends Seeder
{
    public function run(): void
    {
        $catalogo = [
            [
                'codigo' => 'TEMP-AGUA',
                'nombre' => 'Temperatura del agua',
                'tipo' => 'temperatura',
                'unidad' => ['nombre' => 'Grado Celsius', 'simbolo' => '°C'],
            ],
            [
                'codigo' => 'NIVEL-AGUA',
                'nombre' => 'Nivel del agua',
                'tipo' => 'nivel',
                'unidad' => ['nombre' => 'Centímetro', 'simbolo' => 'cm'],
            ],
            [
                'codigo' => 'FLUJO-AGUA',
                'nombre' => 'Flujo del agua',
                'tipo' => 'flujo',
                'unidad' => ['nombre' => 'Litro por minuto', 'simbolo' => 'L/min'],
            ],
            [
                'codigo' => 'VOLTAJE',
                'nombre' => 'Voltaje generado',
                'tipo' => 'voltaje',
                'unidad' => ['nombre' => 'Voltio', 'simbolo' => 'V'],
            ],
        ];

        foreach ($catalogo as $item) {
            $unidad = Unidad::updateOrCreate(
                ['nombre' => $item['unidad']['nombre']],
                [
                    'simbolo' => $item['unidad']['simbolo'],
                    'descripcion' => null,
                ],
            );

            Sensor::updateOrCreate(
                ['codigo' => $item['codigo']],
                [
                    'nombre' => $item['nombre'],
                    'tipo' => $item['tipo'],
                    'unidad_id' => $unidad->id,
                    'descripcion' => null,
                    'ubicacion' => null,
                    'activo' => true,
                ],
            );
        }
    }
}
