<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RangoAlerta extends Model
{
    protected $table = 'rangos_alerta';

    protected $fillable = [
        'sensor_id',
        'valor_minimo',
        'valor_maximo',
        'margen_advertencia',
        'activo',
    ];

    protected function casts(): array
    {
        return [
            'valor_minimo' => 'decimal:4',
            'valor_maximo' => 'decimal:4',
            'margen_advertencia' => 'decimal:4',
            'activo' => 'boolean',
        ];
    }

    public function sensor(): BelongsTo
    {
        return $this->belongsTo(Sensor::class);
    }
}
