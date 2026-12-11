<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MedicionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sensor' => [
                'id' => $this->sensor->id,
                'codigo' => $this->sensor->codigo,
                'nombre' => $this->sensor->nombre,
                'tipo' => $this->sensor->tipo,
                'unidad' => [
                    'nombre' => $this->sensor->unidad->nombre,
                    'simbolo' => $this->sensor->unidad->simbolo,
                ],
            ],
            'valor' => $this->valor,
            'fecha_medicion' => $this->fecha_medicion->toIso8601String(),
            'es_prueba' => $this->es_prueba,
        ];
    }
}
