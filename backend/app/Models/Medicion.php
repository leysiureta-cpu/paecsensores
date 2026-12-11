<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Medicion extends Model
{
    protected $table = 'mediciones';

    protected $fillable = [
        'sensor_id',
        'valor',
        'fecha_medicion',
        'es_prueba',
    ];

    protected function casts(): array
    {
        return [
            'valor' => 'decimal:4',
            'fecha_medicion' => 'datetime',
            'es_prueba' => 'boolean',
        ];
    }

    public function sensor(): BelongsTo
    {
        return $this->belongsTo(Sensor::class);
    }
}
