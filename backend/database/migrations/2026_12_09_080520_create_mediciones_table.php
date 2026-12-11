<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mediciones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sensor_id')
                ->constrained('sensores')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
            $table->decimal('valor', 12, 4);
            $table->dateTime('fecha_medicion');
            $table->boolean('es_prueba')->default(false);
            $table->timestamps();
            $table->index(['sensor_id', 'fecha_medicion']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mediciones');
    }
};
