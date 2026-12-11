<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rangos_alerta', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sensor_id')
                ->unique()
                ->constrained('sensores')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
            $table->decimal('valor_minimo', 12, 4)->nullable();
            $table->decimal('valor_maximo', 12, 4)->nullable();
            $table->decimal('margen_advertencia', 12, 4)->nullable();
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rangos_alerta');
    }
};
