<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Sensor extends Model
{
    public const TIPOS = ['temperatura', 'nivel', 'flujo', 'voltaje'];

    protected $table = 'sensores';

    protected $fillable = [
        'codigo',
        'nombre',
        'tipo',
        'unidad_id',
        'descripcion',
        'ubicacion',
        'activo',
    ];

    protected function casts(): array
    {
        return [
            'activo' => 'boolean',
        ];
    }

    public function unidad(): BelongsTo
    {
        return $this->belongsTo(Unidad::class);
    }

    public function mediciones(): HasMany
    {
        return $this->hasMany(Medicion::class);
    }

    public function ultimaMedicion(): HasOne
    {
        return $this->hasOne(Medicion::class)->latestOfMany('fecha_medicion');
    }

    public function rangoAlerta(): HasOne
    {
        return $this->hasOne(RangoAlerta::class);
    }
}
