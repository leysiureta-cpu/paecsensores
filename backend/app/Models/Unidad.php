<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Unidad extends Model
{
    protected $table = 'unidades';

    protected $fillable = [
        'nombre',
        'simbolo',
        'descripcion',
    ];

    public function sensores(): HasMany
    {
        return $this->hasMany(Sensor::class);
    }
}
